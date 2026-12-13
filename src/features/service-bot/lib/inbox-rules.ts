/**
 * The staff chat screen's rules: who may open it and which conversations,
 * when the bot answers, when a conversation waits for staff, and when staff
 * may still write freely. Pure.
 */

export type ConversationMode = "bot" | "staff";
export type MessageAuthor = "customer" | "bot" | "staff";
export type ConversationState = "waiting" | "staff" | "bot" | "quiet";

export const STATE_LABELS: Record<ConversationState, string> = {
  waiting: "ממתין לצוות",
  staff: "בטיפול צוות",
  bot: "הבוט עונה",
  quiet: "טופל",
};

/** Meta allows free text only this long after the customer's last message. */
export const SERVICE_WINDOW_HOURS = 24;
export const MAX_REPLY_LENGTH = 4096;

export interface BotSwitches {
  readonly global: boolean;
  /** Per branch; a branch with no row is off. */
  readonly branches: ReadonlyMap<string, boolean>;
}

export function switchesFromRows(rows: readonly { branch_id: string | null; enabled: boolean }[]): BotSwitches {
  return {
    global: rows.some((row) => row.branch_id === null && row.enabled),
    branches: new Map(rows.flatMap((row) => (row.branch_id === null ? [] : [[row.branch_id, row.enabled] as const]))),
  };
}

export interface InboxConversation {
  readonly branchId: string | null;
  readonly mode: ConversationMode;
  readonly lastMessageAuthor: MessageAuthor | null;
  readonly lastCustomerMessageAt: string | null;
  readonly handledAt: string | null;
  readonly hasOpenHandoff: boolean;
}

/** The bot answers a conversation in bot mode while the global switch and its branch's switch are on. */
export function botAnswers(conversation: InboxConversation, switches: BotSwitches): boolean {
  if (conversation.mode !== "bot" || !switches.global) return false;
  return conversation.branchId === null || switches.branches.get(conversation.branchId) === true;
}

function handledSinceCustomer(conversation: InboxConversation): boolean {
  const { handledAt, lastCustomerMessageAt } = conversation;
  return handledAt !== null && lastCustomerMessageAt !== null && handledAt >= lastCustomerMessageAt;
}

/**
 * Waiting: an open handoff, or the customer wrote last, the bot will not
 * answer and staff did not mark it handled since. Otherwise named by who
 * handles it.
 */
export function conversationState(conversation: InboxConversation, switches: BotSwitches): ConversationState {
  if (conversation.hasOpenHandoff) return "waiting";
  const answers = botAnswers(conversation, switches);
  if (conversation.lastMessageAuthor === "customer" && !answers && !handledSinceCustomer(conversation)) {
    return "waiting";
  }
  if (conversation.mode === "staff") return "staff";
  return answers ? "bot" : "quiet";
}

export function inServiceWindow(lastCustomerMessageAt: string | null, now: Date): boolean {
  if (lastCustomerMessageAt === null) return false;
  const last = new Date(lastCustomerMessageAt).getTime();
  if (Number.isNaN(last)) return false;
  return now.getTime() - last < SERVICE_WINDOW_HOURS * 60 * 60 * 1000;
}

export interface InboxViewer {
  readonly isAdmin: boolean;
  readonly managedBranchIds: readonly string[];
}

/** Admins and Branch managers; a plain trainer has no access. */
export function canUseInbox(viewer: InboxViewer): boolean {
  return viewer.isAdmin || viewer.managedBranchIds.length > 0;
}

/** A manager sees their branches' conversations and those with no branch yet (new leads). */
export function canSeeConversation(viewer: InboxViewer, branchId: string | null): boolean {
  if (!canUseInbox(viewer)) return false;
  return viewer.isAdmin || branchId === null || viewer.managedBranchIds.includes(branchId);
}

export function replyProblem(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed === "") return "כתבו הודעה";
  if (Array.from(trimmed).length > MAX_REPLY_LENGTH) return `ההודעה ארוכה מ-${MAX_REPLY_LENGTH} תווים`;
  return null;
}
