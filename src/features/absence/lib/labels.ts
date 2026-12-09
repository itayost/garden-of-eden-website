import { RECENT_WINDOW_DAYS } from "@/lib/attendance/recent";
import { daysBetween, shortDate } from "@/lib/utils/iso-date";
import { ABSENT_AFTER_DAYS } from "./rules";

/** How a last training reads in a table cell. Pure. */
export interface LastTrainedLabel {
  /** "3.12"; null when the player did not train in the window read. */
  readonly date: string | null;
  /** "היום", "אתמול", "לפני 5 ימים", or "מעל 60 יום". */
  readonly ago: string;
  /** Away ABSENT_AFTER_DAYS or more: the cell is marked. */
  readonly away: boolean;
}

export function agoText(days: number): string {
  if (days <= 0) return "היום";
  if (days === 1) return "אתמול";
  return `לפני ${days} ימים`;
}

/**
 * The "אימון אחרון" cell of a retention row. Null when the row matched no
 * trainee, so nothing can be said.
 */
export function lastTrainedLabel(
  profileId: string | null,
  lastTrained: Readonly<Record<string, string>>,
  today: string,
): LastTrainedLabel | null {
  if (profileId === null) return null;
  const day = lastTrained[profileId];
  if (day === undefined) return { date: null, ago: `מעל ${RECENT_WINDOW_DAYS} יום`, away: true };
  const days = daysBetween(day, today);
  return { date: shortDate(day), ago: agoText(days), away: days >= ABSENT_AFTER_DAYS };
}
