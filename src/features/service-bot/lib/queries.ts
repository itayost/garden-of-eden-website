/**
 * Reads for the staff chat screen and the staff board, with the service role
 * behind requireInboxStaff(). A failed read throws: the admin error page, not
 * an empty inbox, and never a conversation shown to the wrong manager.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import { readInChunks } from "@/lib/supabase/in-chunks";
import { contactLabel, profilePhone, type ContactLabel, type PhoneMatches } from "./contacts";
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
import { conversationsTable, handoffsTable, messagesTable } from "./tables";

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
  readonly customer_waiting_since: string | null;
  readonly last_message: { author: MessageAuthor; kind: string; body: string | null; sent_at: string } | null;
}

const CONVERSATION_COLUMNS =
  "id, phone, contact_name, mode, branch_id, last_customer_message_at, customer_waiting_since, " +
  "last_message:wa_messages!wa_conversations_last_message_id_fkey(author, kind, body, sent_at)";

interface HandoffRecord {
  readonly conversation_id: string;
  readonly reason: string;
  readonly summary: string | null;
  readonly opened_at: string;
}

export interface LastMessage {
  readonly author: MessageAuthor;
  readonly kind: string;
  readonly body: string | null;
  readonly sentAt: string;
}

export interface InboxRow {
  readonly id: string;
  readonly contact: ContactLabel;
  /** The stored branch, else the branches of the trainees behind the number. Empty: admins only. */
  readonly branchIds: readonly string[];
  readonly state: ConversationState;
  readonly lastMessage: LastMessage | null;
  /** When the conversation started waiting: the handoff, else the first unanswered customer message. */
  readonly waitingSince: string | null;
}

function orThrow<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data as T;
}

/** Every open handoff, by conversation. There is at most one per conversation and few at all. */
async function loadOpenHandoffs(db: Db): Promise<Map<string, HandoffRecord>> {
  const rows = orThrow<HandoffRecord[]>(
    await handoffsTable(db).select("conversation_id, reason, summary, opened_at").is("closed_at", null),
    "wa_handoffs",
  );
  return new Map((rows ?? []).map((row) => [row.conversation_id, row]));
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
      db.from("profiles").select("id, guardian_phone, full_name").is("deleted_at", null).order("id"),
    ),
    readInChunks([...waPhones], "phone", () => db.from("leads").select("id, phone, name").order("id")),
  ]);
  const traineeRows = orThrow(trainees, "profiles by phone").flatMap((r) =>
    r.phone ? [{ id: r.id, phone: r.phone, full_name: r.full_name }] : [],
  );
  const childRows = orThrow(children, "profiles by guardian phone").flatMap((r) =>
    r.guardian_phone ? [{ id: r.id, guardian_phone: r.guardian_phone, full_name: r.full_name }] : [],
  );
  const leadRows = orThrow(leads, "leads by phone").flatMap((r) => (r.phone ? [{ phone: r.phone, name: r.name }] : []));

  const profileIds = [...new Set([...traineeRows, ...childRows].map((r) => r.id))];
  const memberships = orThrow(
    await readInChunks(profileIds, "profile_id", () =>
      db.from("profile_branches").select("profile_id, branch_id").order("profile_id").order("branch_id"),
    ),
    "profile_branches",
  );
  const branchesByProfile = new Map<string, string[]>();
  for (const row of memberships) {
    branchesByProfile.set(row.profile_id, [...(branchesByProfile.get(row.profile_id) ?? []), row.branch_id]);
  }
  return { trainees: traineeRows, children: childRows, leads: leadRows, branchesByProfile };
}

/** Who is behind one conversation and its branches, for the screen and every staff action. */
export async function loadContact(
  db: Db,
  conversation: { phone: string; contactName: string | null; branchId: string | null },
): Promise<{ contact: ContactLabel; branchIds: string[] }> {
  const matches = await loadPhoneMatches(db, [conversation.phone]);
  const contact = contactLabel(conversation.phone, conversation.contactName, matches);
  return { contact, branchIds: conversationBranches(conversation.branchId, contact.branchIds) };
}

const lastMessageOf = (record: ConversationRecord): LastMessage | null =>
  record.last_message
    ? {
        author: record.last_message.author,
        kind: record.last_message.kind,
        body: record.last_message.body,
        sentAt: record.last_message.sent_at,
      }
    : null;

function toRow(record: ConversationRecord, handoff: HandoffRecord | undefined, matches: PhoneMatches): InboxRow {
  const contact = contactLabel(record.phone, record.contact_name, matches);
  return {
    id: record.id,
    contact,
    branchIds: conversationBranches(record.branch_id, contact.branchIds),
    state: conversationState({
      mode: record.mode,
      lastMessageAuthor: record.last_message?.author ?? null,
      customerWaitingSince: record.customer_waiting_since,
      hasOpenHandoff: handoff !== undefined,
    }),
    lastMessage: lastMessageOf(record),
    waitingSince: handoff?.opened_at ?? record.customer_waiting_since,
  };
}

const sentAtOf = (row: InboxRow) => row.lastMessage?.sentAt ?? "";

/**
 * The conversations the viewer may see, newest first, waiting ones on top.
 * Every waiting conversation is read, however old; `waitingOnly` (the staff
 * board) reads nothing else.
 */
export async function loadInbox(
  db: Db,
  viewer: InboxViewer,
  options: { waitingOnly?: boolean } = {},
): Promise<InboxRow[]> {
  const handoffs = await loadOpenHandoffs(db);
  // Ids come from the handoffs table itself, never from the request.
  const waitingFilter = [
    "customer_waiting_since.not.is.null",
    ...(handoffs.size > 0 ? [`id.in.(${[...handoffs.keys()].join(",")})`] : []),
  ].join(",");
  const [waiting, newest] = await Promise.all([
    conversationsTable(db).select(CONVERSATION_COLUMNS).or(waitingFilter),
    options.waitingOnly
      ? Promise.resolve({ data: [], error: null })
      : conversationsTable(db)
          .select(CONVERSATION_COLUMNS)
          .order("last_message_at", { ascending: false, nullsFirst: false })
          .limit(INBOX_LIMIT),
  ]);
  const byId = new Map<string, ConversationRecord>();
  for (const record of [
    ...orThrow<ConversationRecord[]>(waiting, "wa_conversations waiting"),
    ...orThrow<ConversationRecord[]>(newest, "wa_conversations newest"),
  ]) {
    byId.set(record.id, record);
  }
  const records = [...byId.values()];

  const matches = await loadPhoneMatches(db, records.map((r) => r.phone));
  const rows = records
    .map((record) => toRow(record, handoffs.get(record.id), matches))
    .filter((row) => canSeeConversation(viewer, row.branchIds))
    .filter((row) => !options.waitingOnly || row.state === "waiting")
    .sort((a, b) => (sentAtOf(a) < sentAtOf(b) ? 1 : sentAtOf(a) > sentAtOf(b) ? -1 : 0));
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

export interface Thread extends InboxRow {
  /** Free text is allowed: under 24 hours since the customer's last message. */
  readonly inWindow: boolean;
  readonly handoff: { readonly reason: string; readonly summary: string | null } | null;
  /** As stored; "טופל" sends it back so a message that arrived since is never hidden. */
  readonly customerWaitingSince: string | null;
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

/** One conversation with its messages, or null when it is missing or not the viewer's to see. */
export async function loadThread(db: Db, viewer: InboxViewer, conversationId: string, now: Date): Promise<Thread | null> {
  const [conversation, handoff] = await Promise.all([
    conversationsTable(db).select(CONVERSATION_COLUMNS).eq("id", conversationId).maybeSingle(),
    handoffsTable(db)
      .select("conversation_id, reason, summary, opened_at")
      .eq("conversation_id", conversationId)
      .is("closed_at", null)
      .maybeSingle(),
  ]);
  const record = orThrow<ConversationRecord | null>(conversation, "wa_conversations");
  if (!record) return null;
  const open = orThrow<HandoffRecord | null>(handoff, "wa_handoffs") ?? undefined;

  const matches = await loadPhoneMatches(db, [record.phone]);
  const row = toRow(record, open, matches);
  if (!canSeeConversation(viewer, row.branchIds)) return null;

  const messageRows = orThrow<MessageRecord[]>(
    await messagesTable(db)
      .select("id, author, kind, body, sent_at, staff:profiles!wa_messages_staff_id_fkey(full_name)")
      .eq("conversation_id", conversationId)
      .order("sent_at", { ascending: false })
      .limit(THREAD_LIMIT),
    "wa_messages",
  );

  return {
    ...row,
    inWindow: inServiceWindow(record.last_customer_message_at, now),
    handoff: open ? { reason: open.reason, summary: open.summary } : null,
    customerWaitingSince: record.customer_waiting_since,
    messages: (messageRows ?? []).map((m) => ({
      id: m.id,
      author: m.author,
      staffName: m.staff?.full_name ?? null,
      kind: m.kind,
      body: m.body,
      sentAt: m.sent_at,
    })),
  };
}
