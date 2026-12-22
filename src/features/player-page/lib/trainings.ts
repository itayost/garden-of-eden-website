import type { HistoryEntry, HistoryStatus, HistorySummary } from "@/lib/schedule/training-history";

/** How many bookings ahead the overview shows; the rest of its rows are what already happened. */
const UPCOMING_SHOWN = 2;

/** The overview's rows: the nearest bookings and then the latest trainings, newest first as in the full list. */
export function recentTrainings(entries: readonly HistoryEntry[], count: number): HistoryEntry[] {
  const upcoming = entries.filter((e) => e.status === "upcoming").slice(-UPCOMING_SHOWN);
  const past = entries.filter((e) => e.status !== "upcoming");
  return [...upcoming, ...past].slice(0, count);
}

const counted = (count: number, one: string, many: string) => (count === 0 ? null : count === 1 ? one : `${count} ${many}`);

/** "31 אימונים · 2 ביטולים מאוחרים · עתידי אחד", leaving out what is zero. */
export function trainingsLine(summary: HistorySummary): string {
  return [
    counted(summary.attended, "אימון אחד", "אימונים"),
    counted(summary.lateCancel, "ביטול מאוחר אחד", "ביטולים מאוחרים"),
    counted(summary.cancelled + summary.removed, "ביטול אחד", "ביטולים"),
    counted(summary.upcoming, "עתידי אחד", "עתידיים"),
  ]
    .filter((part) => part !== null)
    .join(" · ");
}

export const HISTORY_STATUS_LABELS: Record<HistoryStatus, string> = {
  attended: "התאמן",
  late_cancel: "ביטול מאוחר",
  cancelled: "בוטל",
  removed: "הוסר",
  called_off: "האימון בוטל",
  upcoming: "עתידי",
};

export const HISTORY_STATUS_TONES: Record<HistoryStatus, "done" | "danger" | "neutral"> = {
  attended: "done",
  late_cancel: "danger",
  cancelled: "neutral",
  removed: "neutral",
  called_off: "neutral",
  upcoming: "neutral",
};
