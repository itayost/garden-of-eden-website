/**
 * Reads for the staff chat screen, its actions and the staff board, with the
 * service role behind requireInboxStaff(). A failed read throws: the admin
 * error page, not an empty inbox, and never a conversation shown to the
 * wrong manager.
 */
import "server-only";

import { mustRead, type Db } from "@/lib/supabase/must-read";
import { readInChunks } from "@/lib/supabase/in-chunks";
import { readBranchIdsByProfile } from "@/features/branches/lib/memberships";
import {
  contactLabel,
  matchedBranches,
  profilePhone,
  type ContactLabel,
  type PhoneMatches,
} from "./contacts";
import {
  canSeeConversation,
  conversationBranches,
  conversationState,
  inServiceWindow,
  type ConversationMode,
  type ConversationState,
  type InboxViewer,
  type MessageAuthor,
} from "./inbox-rules";
import type { BotSwitch } from "./bot/gate";
import { peopleBehind, type PersonBehind } from "./identify";
import { staffReplyGreeting, staffReplyText } from "./staff-reply";
import { botSettingsTable, conversationsTable, handoffsTable, messagesTable } from "./tables";

const must = mustRead("whatsapp inbox");

/** The newest conversations the list shows, besides every waiting one. */
const INBOX_LIMIT = 200;
/** The newest messages a conversation shows. */
const THREAD_LIMIT = 300;

interface ConversationRecord {
  readonly id: string;
  readonly phone: string;
  readonly contact_name: string | null;
  readonly mode: ConversationMode;
  readonly branch_id: string | null;
  readonly last_customer_message_at: string | null;
  readonly waiting_since: string | null;
  readonly last_message_id: string | null;
  readonly last_message: StoredLastMessage | null;
  /** The latest message the system sent by itself (a Weekly report); kept apart from last_message. */
  readonly last_system: StoredLastMessage | null;
}

interface StoredLastMessage {
  readonly author: MessageAuthor;
  readonly kind: string;
  readonly body: string | null;
  readonly sent_at: string;
}

const CONVERSATION_COLUMNS =
  "id, phone, contact_name, mode, branch_id, last_customer_message_at, waiting_since, last_message_id, " +
  "last_message:wa_messages!wa_conversations_last_message_id_fkey(author, kind, body, sent_at), " +
  "last_system:wa_messages!wa_conversations_last_system_message_id_fkey(author, kind, body, sent_at)";

export interface LastMessage {
  readonly author: MessageAuthor;
  readonly kind: string;
  readonly body: string | null;
  readonly sentAt: string;
}

export interface InboxRow {
  readonly id: string;
  readonly contact: ContactLabel;
  /** The trainees' branches, else the stored one. Empty: admins and every manager. */
  readonly branchIds: readonly string[];
  readonly state: ConversationState;
  readonly lastMessage: LastMessage | null;
  /** Since when it waits for staff; null when it does not. */
  readonly waitingSince: string | null;
}

/** Trainees, parents and leads behind these WhatsApp numbers, with the trainees' branches. */
async function loadPhoneMatches(db: Db, waPhones: readonly string[]): Promise<PhoneMatches> {
  if (waPhones.length === 0) return { trainees: [], children: [], leads: [], branchesByProfile: new Map() };
  const plus = waPhones.map(profilePhone);
  const [trainees, children, leads] = await Promise.all([
    readInChunks(plus, "phone", () =>
      db.from("profiles").select("id, phone, full_name").eq("role", "trainee").is("deleted_at", null).order("id"),
    ),
    readInChunks(plus, "guardian_phone", () =>
      db.from("profiles").select("id, guardian_phone, full_name").eq("role", "trainee").is("deleted_at", null).order("id"),
    ),
    readInChunks([...waPhones], "phone", () => db.from("leads").select("id, phone, name, tab:lead_tabs!leads_tab_id_fkey(slug)").order("id")),
  ]);
  const traineeRows = must("profiles by phone", trainees).flatMap((r) =>
    r.phone ? [{ id: r.id, phone: r.phone, full_name: r.full_name }] : [],
  );
  const childRows = must("profiles by guardian phone", children).flatMap((r) =>
    r.guardian_phone ? [{ id: r.id, guardian_phone: r.guardian_phone, full_name: r.full_name }] : [],
  );
  const leadRows = must("leads by phone", leads).flatMap((r) =>
    r.phone ? [{ id: r.id, phone: r.phone, name: r.name, tabSlug: r.tab?.slug ?? null }] : [],
  );
  const profileIds = [...new Set([...traineeRows, ...childRows].map((r) => r.id))];
  // An empty branch list opens a conversation to every manager, so a failed read throws.
  const branchesByProfile = must("profile_branches", await readBranchIdsByProfile(db, profileIds));
  return { trainees: traineeRows, children: childRows, leads: leadRows, branchesByProfile };
}

/** The newer of the conversation's last message and its last system message. */
function shownMessage(record: ConversationRecord): StoredLastMessage | null {
  const { last_message: last, last_system: system } = record;
  if (!system) return last;
  return last && last.sent_at >= system.sent_at ? last : system;
}

function toRow(record: ConversationRecord, matches: PhoneMatches): InboxRow {
  const message = shownMessage(record);
  return {
    id: record.id,
    contact: contactLabel(record.phone, record.contact_name, matches),
    branchIds: conversationBranches(matchedBranches(record.phone, matches), record.branch_id),
    state: conversationState({
      mode: record.mode,
      lastMessageAuthor: message?.author ?? null,
      waitingSince: record.waiting_since,
    }),
    lastMessage: message ? { author: message.author, kind: message.kind, body: message.body, sentAt: message.sent_at } : null,
    waitingSince: record.waiting_since,
  };
}

/** Waiting first, then newest message first. */
function byInboxOrder(a: InboxRow, b: InboxRow): number {
  const waiting = Number(b.state === "waiting") - Number(a.state === "waiting");
  if (waiting !== 0) return waiting;
  const x = a.lastMessage?.sentAt ?? "";
  const y = b.lastMessage?.sentAt ?? "";
  return x === y ? 0 : x < y ? 1 : -1;
}

/**
 * The conversations the viewer may see, waiting ones on top. Every waiting
 * conversation is read, however old; `waitingOnly` (the staff board) reads
 * nothing else. The newest conversations and those the system wrote to
 * lately are read apart, so a Friday of Weekly reports never pushes a
 * conversation with the customer out of the list.
 */
export async function loadInbox(
  db: Db,
  viewer: InboxViewer,
  options: { waitingOnly?: boolean } = {},
): Promise<InboxRow[]> {
  const waitingRead = conversationsTable(db).select(CONVERSATION_COLUMNS).not("waiting_since", "is", null);
  // Both orders match their indexes (DESC NULLS LAST).
  const newestBy = (column: "last_message_at" | "last_system_message_at") =>
    conversationsTable(db)
      .select(CONVERSATION_COLUMNS)
      .not(column, "is", null)
      .order(column, { ascending: false, nullsFirst: false })
      .limit(INBOX_LIMIT);
  const reads = options.waitingOnly
    ? [waitingRead]
    : [waitingRead, newestBy("last_message_at"), newestBy("last_system_message_at")];
  const results = await Promise.all(reads);
  const byId = new Map<string, ConversationRecord>(
    results.flatMap((result) => must<ConversationRecord[]>("wa_conversations inbox", result)).map((record) => [record.id, record]),
  );
  const records = [...byId.values()];
  const matches = await loadPhoneMatches(db, records.map((r) => r.phone));
  return records
    .map((record) => toRow(record, matches))
    .filter((row) => canSeeConversation(viewer, row.branchIds))
    .sort(byInboxOrder);
}

/** The newest change to any conversation: the screen refreshes when it moves. */
export async function loadInboxVersion(db: Db): Promise<string> {
  const latest = must<{ updated_at: string } | null>(
    "wa_conversations version",
    await conversationsTable(db).select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
  );
  return latest?.updated_at ?? "";
}

export interface VisibleConversation {
  readonly row: InboxRow;
  readonly phone: string;
  readonly contactName: string | null;
  readonly lastCustomerMessageAt: string | null;
  /** The version "טופל" sends back: refused once another message came in. */
  readonly lastMessageId: string | null;
}

/** One conversation, or null when it is missing or not the viewer's to see. */
export async function loadVisibleConversation(
  db: Db,
  viewer: InboxViewer,
  conversationId: string,
): Promise<VisibleConversation | null> {
  const record = must<ConversationRecord | null>(
    "wa_conversations",
    await conversationsTable(db).select(CONVERSATION_COLUMNS).eq("id", conversationId).maybeSingle(),
  );
  if (!record) return null;
  const row = toRow(record, await loadPhoneMatches(db, [record.phone]));
  if (!canSeeConversation(viewer, row.branchIds)) return null;
  return {
    row,
    phone: record.phone,
    contactName: record.contact_name,
    lastCustomerMessageAt: record.last_customer_message_at,
    lastMessageId: record.last_message_id,
  };
}

/** The active branches in display order: the ones with a bot switch. */
export async function loadActiveBranches(db: Db): Promise<{ id: string; name: string }[]> {
  const rows = must("branches", await db.from("branches").select("id, name_he").eq("is_active", true).order("order_index"));
  return (rows ?? []).map((row) => ({ id: row.id, name: row.name_he }));
}

/** The bot's switches as stored; a missing row is on. */
export async function loadBotSwitches(db: Db): Promise<BotSwitch[]> {
  const rows = must<{ branch_id: string | null; enabled: boolean }[]>(
    "wa_bot_settings",
    await botSettingsTable(db).select("branch_id, enabled"),
  );
  return rows.map((row) => ({ branchId: row.branch_id, enabled: row.enabled }));
}

export interface BotConversationRead {
  readonly id: string;
  readonly phone: string;
  readonly mode: ConversationMode;
  readonly storedBranchId: string | null;
  readonly lastMessageId: string | null;
}

/** One conversation's row as the bot needs it, or null when it is gone. */
export async function loadBotConversation(db: Db, conversationId: string): Promise<BotConversationRead | null> {
  const record = must<Pick<ConversationRecord, "id" | "phone" | "mode" | "branch_id" | "last_message_id"> | null>(
    "wa_conversations",
    await conversationsTable(db).select("id, phone, mode, branch_id, last_message_id").eq("id", conversationId).maybeSingle(),
  );
  return record
    ? {
        id: record.id,
        phone: record.phone,
        mode: record.mode,
        storedBranchId: record.branch_id,
        lastMessageId: record.last_message_id,
      }
    : null;
}

/** Who writes from a number: the conversation's branches (the trainees', else the stored one) and the trainees behind it. */
export async function loadBotContact(
  db: Db,
  conversation: BotConversationRead,
): Promise<{ branchIds: string[]; people: PersonBehind[] }> {
  const people = peopleBehind(conversation.phone, await loadPhoneMatches(db, [conversation.phone]));
  return {
    branchIds: conversationBranches(
      people.flatMap((person) => person.branchIds),
      conversation.storedBranchId,
    ),
    people,
  };
}

export interface ThreadMessage {
  readonly id: string;
  readonly author: MessageAuthor;
  readonly staffName: string | null;
  readonly kind: string;
  readonly body: string | null;
  readonly sentAt: string;
}

export interface Thread extends InboxRow {
  /** Free text is allowed: under 24 hours since the customer's last message. */
  readonly inWindow: boolean;
  readonly handoff: { readonly reason: string; readonly summary: string | null } | null;
  readonly lastMessageId: string | null;
  /** What the callback template says to this customer, word for word. */
  readonly callbackText: string;
  /** Newest first: the screen lays them out bottom up. */
  readonly messages: readonly ThreadMessage[];
}

interface MessageRecord {
  readonly id: string;
  readonly author: MessageAuthor;
  readonly kind: string;
  readonly body: string | null;
  readonly sent_at: string;
  readonly staff: { full_name: string | null } | null;
}

/** One conversation with its messages and open handoff, or null when it is not the viewer's to see. */
export async function loadThread(db: Db, viewer: InboxViewer, conversationId: string, now: Date): Promise<Thread | null> {
  // The messages and handoff are read alongside and dropped when the viewer may not see it.
  const [conversation, messages, handoff] = await Promise.all([
    loadVisibleConversation(db, viewer, conversationId),
    messagesTable(db)
      .select("id, author, kind, body, sent_at, staff:profiles!wa_messages_staff_id_fkey(full_name)")
      .eq("conversation_id", conversationId)
      .order("sent_at", { ascending: false })
      .limit(THREAD_LIMIT),
    handoffsTable(db).select("reason, summary").eq("conversation_id", conversationId).is("closed_at", null).maybeSingle(),
  ]);
  if (!conversation) return null;
  const open = must<{ reason: string; summary: string | null } | null>("wa_handoffs", handoff);
  return {
    ...conversation.row,
    inWindow: inServiceWindow(conversation.lastCustomerMessageAt, now),
    handoff: open,
    lastMessageId: conversation.lastMessageId,
    callbackText: staffReplyText(staffReplyGreeting(conversation.contactName)),
    messages: must<MessageRecord[]>("wa_messages", messages).map((m) => ({
      id: m.id,
      author: m.author,
      staffName: m.staff?.full_name ?? null,
      kind: m.kind,
      body: m.body,
      sentAt: m.sent_at,
    })),
  };
}
