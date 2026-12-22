/**
 * The bot's answer to a conversation that just got a customer message, run
 * after the webhook has stored it and answered Meta.
 *
 * The bot stays silent (the message waits for staff, as the database already
 * marks it) without ANTHROPIC_API_KEY, while staff handle the conversation,
 * for a day after staff wrote in it or the bot handed it off, even once it
 * was marked handled (heldForStaff), while a switch is off or the number is
 * not a test number (bot/gate.ts),
 * and when another message came in while it worked: the run of that message
 * answers instead. Past 30 messages an hour from one phone the conversation
 * goes to staff. A message with no words gets a fixed reply. Otherwise the
 * model answers (agent/run.ts), hands off, or fails, which hands off too.
 *
 * A handoff (wa_open_handoff, one transaction that applies only while the
 * conversation is as the run found it) opens a wa_handoffs row and puts the
 * conversation in staff mode; the fixed handoff text is then sent, and the
 * conversation waits on the staff screen and board until someone marks it
 * handled. A turn that recorded a new lead hands off the same way, with the
 * model's own answer as the text (bot/lead-handoff.ts).
 */
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { mustRead, type Db } from "@/lib/supabase/must-read";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendTextMessage } from "@/lib/whatsapp/client";
import { readJoinCatalog, type JoinCatalog } from "@/features/enrollment/lib/catalog";
import { anthropicClient, type ClientLimits } from "@/features/weekly-reports/lib/writer/client";
import { BOT_FAILURE_TEXT, BOT_HANDOFF_TEXT, BOT_NON_TEXT_TEXT, BOT_OPENING_TEXT } from "../../../../../content/service-bot";
import { recordOutgoing, sendSafely } from "../outgoing";
import { LEAD_HANDOFF_REASON, leadHandoffSummary } from "./lead-handoff";
import {
  loadActiveBranches,
  loadBotContact,
  loadBotConversation,
  loadBotSwitches,
  type BotConversationRead,
} from "../queries";
import { conversationsTable, handoffsTable, messagesTable, openHandoffRpc } from "../tables";
import { runAgent, type AgentOutcome } from "../agent/run";
import { botModel } from "../agent/request";
import { branchIdOf } from "../agent/tool-result";
import { contactNote } from "../identify";
import { botSilence, heldForStaff, testPhonesFrom } from "./gate";
import { botHistory, HISTORY_HOURS, HISTORY_LIMIT, unansweredHasText, type StoredMessage } from "./history";

const must = mustRead("service bot");

/**
 * The webhook route runs 120 seconds at most. No model call starts after 60
 * seconds, and one call takes at most two tries of 20 seconds, so the last
 * call, the send and the writes end well inside the route's time.
 */
const BOT_LIMITS: ClientLimits = { timeoutMs: 20_000, maxRetries: 1 };
const RUN_BUDGET_MS = 60_000;

interface Handoff {
  readonly reason: string;
  readonly summary: string;
  readonly branchId: string | null;
  readonly text: string;
}

/** What the run does: send a text, or hand the conversation to staff. */
type Step = { readonly send: string } | { readonly handoff: Handoff };

const FAILED_TURN: Step = {
  handoff: {
    reason: "תקלה בבוט",
    summary: "הבוט לא הצליח לענות על ההודעה האחרונה.",
    branchId: null,
    text: BOT_FAILURE_TEXT,
  },
};

/**
 * The last day's messages, newest first, at most as many as the bot reads,
 * without the system's own (a Weekly report sent to the number).
 */
async function readRecentMessages(db: Db, conversationId: string): Promise<StoredMessage[]> {
  const since = new Date(Date.now() - HISTORY_HOURS * 60 * 60 * 1000).toISOString();
  const rows = must<{ author: StoredMessage["author"]; kind: string; body: string | null; sent_at: string }[]>(
    "wa_messages recent",
    await messagesTable(db)
      .select("author, kind, body, sent_at")
      .eq("conversation_id", conversationId)
      .neq("author", "system")
      .gte("sent_at", since)
      .order("sent_at", { ascending: false })
      .limit(HISTORY_LIMIT),
  );
  return rows.map((row) => ({ author: row.author, kind: row.kind, body: row.body, sentAt: row.sent_at }));
}

async function hasBotMessage(db: Db, conversationId: string): Promise<boolean> {
  const rows = must<{ id: string }[]>(
    "wa_messages bot",
    await messagesTable(db).select("id").eq("conversation_id", conversationId).eq("author", "bot").limit(1),
  );
  return rows.length > 0;
}

/** Whether staff took part in the conversation lately: their newest message and the bot's newest handoff. */
async function isHeldForStaff(db: Db, conversationId: string): Promise<boolean> {
  const [staff, handoffs] = await Promise.all([
    messagesTable(db)
      .select("sent_at")
      .eq("conversation_id", conversationId)
      .eq("author", "staff")
      .order("sent_at", { ascending: false })
      .limit(1),
    handoffsTable(db)
      .select("opened_at")
      .eq("conversation_id", conversationId)
      .order("opened_at", { ascending: false })
      .limit(1),
  ]);
  const staffRows = must<{ sent_at: string }[]>("wa_messages staff", staff);
  const handoffRows = must<{ opened_at: string }[]>("wa_handoffs newest", handoffs);
  return heldForStaff({
    lastStaffMessageAt: staffRows[0]?.sent_at ?? null,
    lastHandoffAt: handoffRows[0]?.opened_at ?? null,
    now: new Date(),
  });
}

/** Whether the conversation is as the run found it: no new message, still the bot's. */
async function stillCurrent(db: Db, conversation: BotConversationRead): Promise<boolean> {
  const now = must<{ mode: string; last_message_id: string | null } | null>(
    "wa_conversations recheck",
    await conversationsTable(db).select("mode, last_message_id").eq("id", conversation.id).maybeSingle(),
  );
  return now?.mode === "bot" && now.last_message_id === conversation.lastMessageId;
}

async function sendAndRecord(db: Db, conversation: BotConversationRead, text: string): Promise<void> {
  const sent = await sendSafely(() => sendTextMessage(conversation.phone, text));
  if (!sent.success) {
    console.error("[service bot] send failed:", sent.error);
    return;
  }
  const error = await recordOutgoing(db, {
    conversationId: conversation.id,
    sent,
    author: "bot",
    staffId: null,
    kind: "text",
    body: text,
  });
  if (error) console.error("[service bot] storing a sent answer failed:", error);
}

/** Does the step, only while the conversation is as the run found it. */
async function take(db: Db, conversation: BotConversationRead, step: Step): Promise<void> {
  if ("send" in step) {
    if (await stillCurrent(db, conversation)) await sendAndRecord(db, conversation, step.send);
    return;
  }
  const { data: applied, error } = await openHandoffRpc(db, {
    p_conversation_id: conversation.id,
    p_answered_message_id: conversation.lastMessageId,
    p_reason: step.handoff.reason,
    p_summary: step.handoff.summary,
    p_branch_id: step.handoff.branchId,
  });
  if (error) throw new Error(`wa_open_handoff: ${error.message}`);
  if (applied) await sendAndRecord(db, conversation, step.handoff.text);
}

function stepOf(outcome: AgentOutcome, catalog: JoinCatalog, greeted: boolean): Step {
  if (outcome.kind === "answer") {
    const text = greeted ? outcome.text : `${BOT_OPENING_TEXT}\n\n${outcome.text}`;
    if (!outcome.lead) return { send: text };
    // A new lead waits for staff: the answer goes out once the handoff applied.
    return {
      handoff: {
        reason: LEAD_HANDOFF_REASON,
        summary: leadHandoffSummary(outcome.lead),
        branchId: branchIdOf(catalog, outcome.lead.branch),
        text,
      },
    };
  }
  if (outcome.kind === "handoff") {
    return {
      handoff: {
        reason: outcome.reason,
        summary: outcome.summary,
        branchId: branchIdOf(catalog, outcome.branch),
        text: BOT_HANDOFF_TEXT,
      },
    };
  }
  console.error("[service bot] no answer:", outcome.why);
  return FAILED_TURN;
}

/** What the run should do with the conversation, or null to stay silent. */
async function decide(db: Db, conversation: BotConversationRead, started: number): Promise<Step | null> {
  const client = anthropicClient(BOT_LIMITS);
  if (!client) return null;

  const gate = {
    mode: conversation.mode,
    phone: conversation.phone,
    switches: await loadBotSwitches(db),
    testPhones: testPhonesFrom(process.env.WHATSAPP_BOT_TEST_PHONES),
  };
  // The checks that need no branch first, so a silent bot reads no phone matches.
  if (botSilence({ ...gate, branchIds: [], activeBranchIds: [] })) return null;
  // Staff talked to this customer today: what they send now is for staff.
  if (await isHeldForStaff(db, conversation.id)) return null;
  const [contact, activeBranches] = await Promise.all([loadBotContact(db, conversation), loadActiveBranches(db)]);
  const activeBranchIds = activeBranches.map((branch) => branch.id);
  if (botSilence({ ...gate, branchIds: contact.branchIds, activeBranchIds })) return null;

  const [recent, catalog, greeted] = await Promise.all([
    readRecentMessages(db, conversation.id),
    // A failed read is not "nothing on sale": the turn hands off instead.
    readJoinCatalog().catch((error: unknown): JoinCatalog | null => {
      console.error("[service bot] catalog read failed:", error instanceof Error ? error.message : error);
      return null;
    }),
    hasBotMessage(db, conversation.id),
  ]);
  // Already answered, by staff or by an earlier run.
  if (recent[0]?.author !== "customer") return null;

  const limit = await checkRateLimit(`service-bot:${conversation.phone}`, "service_bot");
  if (limit.rateLimited) {
    return { handoff: { reason: "יותר מ-30 הודעות בשעה", summary: "", branchId: null, text: BOT_HANDOFF_TEXT } };
  }
  if (!unansweredHasText(recent)) return { send: BOT_NON_TEXT_TEXT };
  if (!catalog) return FAILED_TURN;

  const outcome = await runAgent({
    client,
    model: botModel(),
    history: botHistory(recent),
    context: { db, conversation, people: contact.people, catalog },
    contactNote: contactNote(contact.people, activeBranches),
    deadline: started + RUN_BUDGET_MS,
  });
  return stepOf(outcome, catalog, greeted);
}

/** Answers one conversation; never throws, so one failure cannot touch the webhook. */
export async function answerConversation(conversationId: string): Promise<void> {
  try {
    const started = Date.now();
    const db = createAdminClient();
    const conversation = await loadBotConversation(db, conversationId);
    if (!conversation) return;
    const step = await decide(db, conversation, started);
    if (step) await take(db, conversation, step);
  } catch (error) {
    console.error("[service bot] run failed:", error instanceof Error ? error.message : error);
  }
}
