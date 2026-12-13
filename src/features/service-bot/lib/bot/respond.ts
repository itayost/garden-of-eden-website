/**
 * The bot's answer to a conversation that just got a customer message, run
 * after the webhook has stored it and answered Meta.
 *
 * The bot stays silent (the message waits for staff, as the database already
 * marks it) without ANTHROPIC_API_KEY, while staff handle the conversation,
 * while a switch is off or the number is not a test number (bot/gate.ts),
 * and when another message came in while it worked: the run of that message
 * answers instead. Past 30 messages an hour from one phone the conversation
 * goes to staff. A message with no words gets a fixed reply. Otherwise the
 * model answers (agent/run.ts), hands off, or fails, which hands off too.
 *
 * A handoff opens a wa_handoffs row, puts the conversation in staff mode and
 * sends the fixed handoff text; the conversation then waits on the staff
 * screen and board until someone marks it handled.
 */
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { mustRead, type Db } from "@/lib/supabase/must-read";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendTextMessage } from "@/lib/whatsapp/client";
import type { WhatsAppResult } from "@/lib/whatsapp/api";
import type { LandingBranchKey } from "@/lib/branches/landing-branches";
import { readJoinCatalog, type JoinCatalog } from "@/features/enrollment/lib/catalog";
import { anthropicClient, type ClientLimits } from "@/features/weekly-reports/lib/writer/client";
import { BOT_FAILURE_TEXT, BOT_HANDOFF_TEXT, BOT_NON_TEXT_TEXT, BOT_OPENING_TEXT } from "../../../../../content/service-bot";
import { loadActiveBranches, loadBotConversation, loadBotSwitches, type BotConversationRead } from "../queries";
import { conversationsTable, handoffsTable, messagesTable } from "../tables";
import { runAgent } from "../agent/run";
import { botModel } from "../agent/request";
import { botSilence, testPhonesFrom } from "./gate";
import { botHistory, HISTORY_HOURS, HISTORY_LIMIT, unansweredHasText, type StoredMessage } from "./history";

const must = mustRead("service bot");

/**
 * The webhook route runs 120 seconds at most. No model call starts after 60
 * seconds, and one call takes at most two tries of 20 seconds, so the last
 * call, the send and the writes end well inside the route's time.
 */
const BOT_LIMITS: ClientLimits = { timeoutMs: 20_000, maxRetries: 1 };
const RUN_BUDGET_MS = 60_000;

const FAILED_TURN = {
  reason: "תקלה בבוט",
  summary: "הבוט לא הצליח לענות על ההודעה האחרונה.",
  branchId: null,
  text: BOT_FAILURE_TEXT,
} as const;

/** The last day's messages, newest first, at most as many as the bot reads. */
async function readRecentMessages(db: Db, conversationId: string, now: Date): Promise<StoredMessage[]> {
  const since = new Date(now.getTime() - HISTORY_HOURS * 60 * 60 * 1000).toISOString();
  const rows = must<{ author: StoredMessage["author"]; kind: string; body: string | null; sent_at: string }[]>(
    "wa_messages recent",
    await messagesTable(db)
      .select("author, kind, body, sent_at")
      .eq("conversation_id", conversationId)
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

/** Whether the conversation is as the run found it: no new message, still the bot's. */
async function stillCurrent(db: Db, conversation: BotConversationRead): Promise<boolean> {
  const now = must<{ mode: string; last_message_id: string | null } | null>(
    "wa_conversations recheck",
    await conversationsTable(db).select("mode, last_message_id").eq("id", conversation.id).maybeSingle(),
  );
  return now?.mode === "bot" && now.last_message_id === conversation.lastMessageId;
}

async function sendAndRecord(db: Db, conversation: BotConversationRead, text: string): Promise<void> {
  const body = Array.from(text).slice(0, 4096).join("");
  let sent: WhatsAppResult;
  try {
    sent = await sendTextMessage(conversation.phone, body);
  } catch (error) {
    sent = { success: false, error: error instanceof Error ? error.message : String(error) };
  }
  if (!sent.success) {
    console.error("[service bot] send failed:", sent.error);
    return;
  }
  const { error } = await messagesTable(db).insert({
    conversation_id: conversation.id,
    wa_message_id: sent.messageId ?? null,
    author: "bot",
    kind: "text",
    body,
    sent_at: new Date().toISOString(),
  });
  if (error) console.error("[service bot] storing a sent answer failed:", error.message);
}

async function handOff(
  db: Db,
  conversation: BotConversationRead,
  handoff: { reason: string; summary: string; branchId: string | null; text: string },
): Promise<void> {
  const { error } = await handoffsTable(db).insert({
    conversation_id: conversation.id,
    reason: handoff.reason,
    summary: handoff.summary || null,
  });
  // One open handoff per conversation: an open one already does the job.
  if (error && error.code !== "23505") throw new Error(`wa_handoffs insert: ${error.message}`);
  const { error: modeError } = await conversationsTable(db)
    .update({
      mode: "staff",
      updated_at: new Date().toISOString(),
      ...(handoff.branchId && !conversation.storedBranchId ? { branch_id: handoff.branchId } : {}),
    })
    .eq("id", conversation.id);
  if (modeError) throw new Error(`wa_conversations staff mode: ${modeError.message}`);
  await sendAndRecord(db, conversation, handoff.text);
}

async function answer(db: Db, conversationId: string): Promise<void> {
  const client = anthropicClient(BOT_LIMITS);
  if (!client) return;
  const started = Date.now();
  const [conversation, switches, activeBranches] = await Promise.all([
    loadBotConversation(db, conversationId),
    loadBotSwitches(db),
    loadActiveBranches(db),
  ]);
  if (!conversation) return;
  const silence = botSilence({
    mode: conversation.mode,
    phone: conversation.phone,
    branchIds: conversation.branchIds,
    activeBranchIds: activeBranches.map((branch) => branch.id),
    switches,
    testPhones: testPhonesFrom(process.env.WHATSAPP_BOT_TEST_PHONES),
  });
  if (silence) return;

  const now = new Date();
  const [recent, catalog, greeted] = await Promise.all([
    readRecentMessages(db, conversation.id, now),
    // A failed read is not "nothing on sale": the turn hands off instead.
    readJoinCatalog().catch((error: unknown): JoinCatalog | null => {
      console.error("[service bot] catalog read failed:", error instanceof Error ? error.message : error);
      return null;
    }),
    hasBotMessage(db, conversation.id),
  ]);
  const latest = recent[0];
  // Already answered, by staff or by an earlier run.
  if (!latest || latest.author !== "customer") return;

  const limit = await checkRateLimit(`service-bot:${conversation.phone}`, "service_bot");
  if (limit.rateLimited) {
    if (!(await stillCurrent(db, conversation))) return;
    await handOff(db, conversation, { reason: "יותר מ-30 הודעות בשעה", summary: "", branchId: null, text: BOT_HANDOFF_TEXT });
    return;
  }
  if (!unansweredHasText(recent)) {
    if (await stillCurrent(db, conversation)) await sendAndRecord(db, conversation, BOT_NON_TEXT_TEXT);
    return;
  }
  if (!catalog) {
    if (await stillCurrent(db, conversation)) await handOff(db, conversation, FAILED_TURN);
    return;
  }

  const outcome = await runAgent({
    client,
    model: botModel(),
    history: botHistory(recent, now),
    context: {
      db,
      conversation: {
        id: conversation.id,
        phone: conversation.phone,
        storedBranchId: conversation.storedBranchId,
        knownCustomer: conversation.knownCustomer,
      },
      catalog,
    },
    deadline: started + RUN_BUDGET_MS,
  });
  if (!(await stillCurrent(db, conversation))) return;

  const branchIdOf = (key: LandingBranchKey | null) =>
    key ? (catalog.branches.find((branch) => branch.key === key)?.id ?? null) : null;
  if (outcome.kind === "answer") {
    await sendAndRecord(db, conversation, greeted ? outcome.text : `${BOT_OPENING_TEXT}\n\n${outcome.text}`);
  } else if (outcome.kind === "handoff") {
    await handOff(db, conversation, { ...outcome, branchId: branchIdOf(outcome.branch), text: BOT_HANDOFF_TEXT });
  } else {
    console.error("[service bot] no answer:", outcome.why);
    await handOff(db, conversation, FAILED_TURN);
  }
}

/** Answers one conversation; never throws, so one failure cannot touch the webhook. */
export async function answerConversation(conversationId: string): Promise<void> {
  try {
    await answer(createAdminClient(), conversationId);
  } catch (error) {
    console.error("[service bot] run failed:", error instanceof Error ? error.message : error);
  }
}
