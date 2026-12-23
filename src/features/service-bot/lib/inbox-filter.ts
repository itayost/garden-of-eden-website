/**
 * The chat list's filters, and how long a conversation has been waiting. Pure.
 */
import type { ConversationState } from "./inbox-rules";

export const INBOX_FILTERS = ["all", "waiting", "staff", "bot", "sent", "quiet"] as const;
export type InboxFilter = (typeof INBOX_FILTERS)[number];

export const INBOX_FILTER_LABELS: Record<InboxFilter, string> = {
  all: "הכל",
  waiting: "ממתינות לצוות",
  staff: "בטיפול צוות",
  bot: "הבוט ענה",
  sent: "הודעה אוטומטית",
  quiet: "טופלו",
};

export function filterInbox<T extends { state: ConversationState }>(rows: readonly T[], filter: InboxFilter): T[] {
  return rows.filter((row) => filter === "all" || row.state === filter);
}

const MINUTE = 60_000;

/** "ממתינה 50 דקות", in whole minutes, then hours, then days. */
export function waitingText(since: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - new Date(since).getTime()) / MINUTE);
  if (!(minutes >= 1)) return "ממתינה עכשיו";
  if (minutes < 60) return `ממתינה ${minutes === 1 ? "דקה" : `${minutes} דקות`}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `ממתינה ${counted(hours, "שעה", "שעתיים", "שעות")}`;
  return `ממתינה ${counted(Math.floor(hours / 24), "יום", "יומיים", "ימים")}`;
}

const counted = (n: number, one: string, two: string, many: string) => (n === 1 ? one : n === 2 ? two : `${n} ${many}`);
