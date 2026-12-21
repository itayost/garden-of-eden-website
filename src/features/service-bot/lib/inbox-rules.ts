/**
 * The staff chat screen's rules: who may open it and which conversations,
 * when a conversation waits for staff, and when staff may still write
 * freely. Pure.
 */
import { canManageBranches, isBranchManager } from "@/lib/branches/branch-scope";

export type ConversationMode = "bot" | "staff";
/** system: sent by the system itself (a Weekly report or "התגעגענו" template). */
export type MessageAuthor = "customer" | "bot" | "staff" | "system";
export type ConversationState = "waiting" | "staff" | "bot" | "sent" | "quiet";

export const STATE_LABELS: Record<ConversationState, string> = {
  waiting: "ממתין לצוות",
  staff: "בטיפול צוות",
  bot: "הבוט ענה",
  sent: "הודעה אוטומטית",
  quiet: "טופל",
};

/** Meta allows free text only this long after the customer's last message. */
const SERVICE_WINDOW_HOURS = 24;
const MAX_REPLY_LENGTH = 4096;

export interface InboxConversation {
  readonly mode: ConversationMode;
  readonly lastMessageAuthor: MessageAuthor | null;
  /** Since when it waits for staff (an unanswered customer message or an open handoff), kept by the database. */
  readonly waitingSince: string | null;
}

/** Waiting while the database says so; otherwise named by who handles it. */
export function conversationState(conversation: InboxConversation): ConversationState {
  if (conversation.waitingSince !== null) return "waiting";
  if (conversation.mode === "staff") return "staff";
  if (conversation.lastMessageAuthor === "bot") return "bot";
  return conversation.lastMessageAuthor === "system" ? "sent" : "quiet";
}

export function inServiceWindow(lastCustomerMessageAt: string | null, now: Date): boolean {
  if (lastCustomerMessageAt === null) return false;
  const last = new Date(lastCustomerMessageAt).getTime();
  if (Number.isNaN(last)) return false;
  return now.getTime() - last < SERVICE_WINDOW_HOURS * 60 * 60 * 1000;
}

export interface InboxViewer {
  readonly role: string;
  readonly managedBranchIds: readonly string[];
}

/** Admins and Branch managers; a plain trainer has no access. */
export function canUseInbox(viewer: InboxViewer): boolean {
  return viewer.role === "admin" || isBranchManager(viewer.role, viewer.managedBranchIds);
}

/**
 * A conversation's branches: those of the trainees behind the number (the
 * trainee, or a parent's children), else the one stored on it (a lead the
 * bot asked). None for an unknown number.
 */
export function conversationBranches(matchedBranchIds: readonly string[], storedBranchId: string | null): string[] {
  if (matchedBranchIds.length > 0) return [...new Set(matchedBranchIds)];
  return storedBranchId !== null ? [storedBranchId] : [];
}

/** A manager sees conversations of a branch they manage and those with no branch (new leads). */
export function canSeeConversation(viewer: InboxViewer, branchIds: readonly string[]): boolean {
  if (!canUseInbox(viewer)) return false;
  return branchIds.length === 0 || canManageBranches(viewer.role, viewer.managedBranchIds, branchIds);
}

export function replyProblem(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed === "") return "כתבו הודעה";
  if (Array.from(trimmed).length > MAX_REPLY_LENGTH) return `ההודעה ארוכה מ-${MAX_REPLY_LENGTH} תווים`;
  return null;
}
