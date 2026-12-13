/**
 * The staff chat screen's rules: who may open it and which conversations,
 * when a conversation waits for staff, and when staff may still write
 * freely. Pure.
 */

export type ConversationMode = "bot" | "staff";
export type MessageAuthor = "customer" | "bot" | "staff";
export type ConversationState = "waiting" | "staff" | "bot" | "quiet";

export const STATE_LABELS: Record<ConversationState, string> = {
  waiting: "ממתין לצוות",
  staff: "בטיפול צוות",
  bot: "הבוט ענה",
  quiet: "טופל",
};

/** Meta allows free text only this long after the customer's last message. */
export const SERVICE_WINDOW_HOURS = 24;
export const MAX_REPLY_LENGTH = 4096;

export interface InboxConversation {
  readonly mode: ConversationMode;
  readonly lastMessageAuthor: MessageAuthor | null;
  /** When we received the first customer message nobody answered yet (set and cleared by the database). */
  readonly customerWaitingSince: string | null;
  readonly hasOpenHandoff: boolean;
}

/**
 * Waiting: an open handoff, or a customer message no bot or staff message
 * answered and nobody marked handled. Otherwise named by who handles it.
 */
export function conversationState(conversation: InboxConversation): ConversationState {
  if (conversation.hasOpenHandoff || conversation.customerWaitingSince !== null) return "waiting";
  if (conversation.mode === "staff") return "staff";
  return conversation.lastMessageAuthor === "bot" ? "bot" : "quiet";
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

/**
 * A conversation's branches: the one stored on it, else those of the trainees
 * behind the number (the trainee, or a parent's children). None for a lead or
 * an unknown number.
 */
export function conversationBranches(storedBranchId: string | null, matchedBranchIds: readonly string[]): string[] {
  return storedBranchId !== null ? [storedBranchId] : [...new Set(matchedBranchIds)];
}

/** A manager sees conversations of a branch they manage and those with no branch (new leads). */
export function canSeeConversation(viewer: InboxViewer, branchIds: readonly string[]): boolean {
  if (!canUseInbox(viewer)) return false;
  return viewer.isAdmin || branchIds.length === 0 || branchIds.some((id) => viewer.managedBranchIds.includes(id));
}

export function replyProblem(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed === "") return "כתבו הודעה";
  if (Array.from(trimmed).length > MAX_REPLY_LENGTH) return `ההודעה ארוכה מ-${MAX_REPLY_LENGTH} תווים`;
  return null;
}
