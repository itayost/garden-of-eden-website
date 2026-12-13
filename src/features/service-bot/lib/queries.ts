/**
 * Reads for the staff chat screen, with the service role behind
 * requireInboxStaff(). A failed read throws: the admin error page, not an
 * empty inbox.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import { contactLabel, profilePhone, type ContactLabel, type PhoneMatches } from "./contacts";
import {
  canSeeConversation,
  conversationState,
  inServiceWindow,
  switchesFromRows,
  type BotSwitches,
  type ConversationMode,
  type ConversationState,
  type InboxViewer,
  type MessageAuthor,
} from "./inbox-rules";
import { botSettingsTable, conversationsTable, handoffsTable, messagesTable } from "./tables";

/** The newest conversations the list shows. */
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
  readonly handled_at: string | null;
  readonly last_message: { author: MessageAuthor; kind: string; body: string | null; sent_at: string } | null;
}

const CONVERSATION_COLUMNS =
  "id, phone, contact_name, mode, branch_id, last_customer_message_at, handled_at, " +
  "last_message:wa_messages!wa_conversations_last_message_id_fkey(author, kind, body, sent_at)";

export interface LastMessage {
  readonly author: MessageAuthor;
  readonly kind: string;
  readonly body: string | null;
  readonly sentAt: string;
}

export interface InboxRow {
  readonly id: string;
  readonly branchId: string | null;
  readonly contact: ContactLabel;
  readonly state: ConversationState;
  readonly lastMessage: LastMessage | null;
  /** The customer's last message, else the last message: what a waiting conversation waits since. */
  readonly waitingSince: string | null;
}

function orThrow<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data as T;
}

export async function loadBotSwitches(db: Db): Promise<BotSwitches> {
  const rows = orThrow<{ branch_id: string | null; enabled: boolean }[]>(
    await botSettingsTable(db).select("branch_id, enabled"),
    "wa_bot_settings",
  );
  return switchesFromRows(rows ?? []);
}

async function openHandoffIds(db: Db, conversationIds: readonly string[]): Promise<Set<string>> {
  if (conversationIds.length === 0) return new Set();
  const rows = orThrow<{ conversation_id: string }[]>(
    await handoffsTable(db).select("conversation_id").is("closed_at", null).in("conversation_id", conversationIds),
    "wa_handoffs",
  );
  return new Set((rows ?? []).map((row) => row.conversation_id));
}

/** Trainees, parents and leads behind these WhatsApp numbers. */
async function loadPhoneMatches(db: Db, waPhones: readonly string[]): Promise<PhoneMatches> {
  if (waPhones.length === 0) return { trainees: [], children: [], leads: [] };
  const plus = waPhones.map(profilePhone);
  const [trainees, children, leads] = await Promise.all([
    db.from("profiles").select("phone, full_name").in("phone", plus).eq("role", "trainee").is("deleted_at", null),
    db.from("profiles").select("guardian_phone, full_name").in("guardian_phone", plus).is("deleted_at", null),
    db.from("leads").select("phone, name").in("phone", [...waPhones]),
  ]);
  return {
    trainees: (orThrow(trainees, "profiles by phone") ?? []).flatMap((r) => (r.phone ? [{ phone: r.phone, full_name: r.full_name }] : [])),
    children: (orThrow(children, "profiles by guardian phone") ?? []).flatMap((r) =>
      r.guardian_phone ? [{ guardian_phone: r.guardian_phone, full_name: r.full_name }] : [],
    ),
    leads: (orThrow(leads, "leads by phone") ?? []).flatMap((r) => (r.phone ? [{ phone: r.phone, name: r.name }] : [])),
  };
}

function inboxConversation(record: ConversationRecord, openHandoffs: ReadonlySet<string>) {
  return {
    branchId: record.branch_id,
    mode: record.mode,
    lastMessageAuthor: record.last_message?.author ?? null,
    lastCustomerMessageAt: record.last_customer_message_at,
    handledAt: record.handled_at,
    hasOpenHandoff: openHandoffs.has(record.id),
  };
}

const lastMessageOf = (record: ConversationRecord): LastMessage | null =>
  record.last_message
    ? { author: record.last_message.author, kind: record.last_message.kind, body: record.last_message.body, sentAt: record.last_message.sent_at }
    : null;

/** The conversations the viewer may see, newest first, waiting ones on top. */
export async function loadInbox(db: Db, viewer: InboxViewer, switches: BotSwitches): Promise<InboxRow[]> {
  const base = conversationsTable(db)
    .select(CONVERSATION_COLUMNS)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(INBOX_LIMIT);
  // Ids come from the viewer's own memberships, never from the request.
  const scoped = viewer.isAdmin
    ? base
    : base.or(`branch_id.is.null,branch_id.in.(${viewer.managedBranchIds.join(",")})`);
  const records = orThrow<ConversationRecord[]>(await scoped, "wa_conversations") ?? [];

  const [openHandoffs, matches] = await Promise.all([
    openHandoffIds(db, records.map((r) => r.id)),
    loadPhoneMatches(db, records.map((r) => r.phone)),
  ]);
  const rows = records.map((record) => ({
    id: record.id,
    branchId: record.branch_id,
    waitingSince: record.last_customer_message_at ?? record.last_message?.sent_at ?? null,
    contact: contactLabel(record.phone, record.contact_name, matches),
    state: conversationState(inboxConversation(record, openHandoffs), switches),
    lastMessage: lastMessageOf(record),
  }));
  return [...rows.filter((r) => r.state === "waiting"), ...rows.filter((r) => r.state !== "waiting")];
}

export interface ThreadMessage {
  readonly id: string;
  readonly author: MessageAuthor;
  readonly staffName: string | null;
  readonly kind: string;
  readonly body: string | null;
  readonly sentAt: string;
}

export interface OpenHandoff {
  readonly reason: string;
  readonly summary: string | null;
  readonly openedAt: string;
}

export interface Thread {
  readonly id: string;
  readonly contact: ContactLabel;
  readonly state: ConversationState;
  /** Free text is allowed: under 24 hours since the customer's last message. */
  readonly inWindow: boolean;
  readonly handoff: OpenHandoff | null;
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

/** One conversation with its messages, or null when it is missing or not the viewer's to see. */
export async function loadThread(
  db: Db,
  viewer: InboxViewer,
  switches: BotSwitches,
  conversationId: string,
  now: Date,
): Promise<Thread | null> {
  const record = orThrow<ConversationRecord | null>(
    await conversationsTable(db).select(CONVERSATION_COLUMNS).eq("id", conversationId).maybeSingle(),
    "wa_conversations",
  );
  if (!record) return null;
  if (!canSeeConversation(viewer, record.branch_id)) return null;

  const [messages, handoff, matches] = await Promise.all([
    messagesTable(db)
      .select("id, author, kind, body, sent_at, staff:profiles!wa_messages_staff_id_fkey(full_name)")
      .eq("conversation_id", conversationId)
      .order("sent_at", { ascending: false })
      .limit(THREAD_LIMIT),
    handoffsTable(db).select("reason, summary, opened_at").eq("conversation_id", conversationId).is("closed_at", null).maybeSingle(),
    loadPhoneMatches(db, [record.phone]),
  ]);
  const messageRows = orThrow<MessageRecord[]>(messages, "wa_messages") ?? [];
  const open = orThrow<{ reason: string; summary: string | null; opened_at: string } | null>(handoff, "wa_handoffs");

  return {
    id: record.id,
    contact: contactLabel(record.phone, record.contact_name, matches),
    state: conversationState(inboxConversation(record, new Set(open ? [record.id] : [])), switches),
    inWindow: inServiceWindow(record.last_customer_message_at, now),
    handoff: open ? { reason: open.reason, summary: open.summary, openedAt: open.opened_at } : null,
    messages: [...messageRows].reverse().map((m) => ({
      id: m.id,
      author: m.author,
      staffName: m.staff?.full_name ?? null,
      kind: m.kind,
      body: m.body,
      sentAt: m.sent_at,
    })),
  };
}
