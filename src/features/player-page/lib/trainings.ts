import type { ArboxEntrance } from "@/lib/attendance/types";
import type { HistoryEntry, HistoryStatus, HistorySummary } from "@/lib/schedule/training-history";

/** A training that already happened: a calendar row, or an entrance Arbox recorded. */
export type PastTraining =
  | { kind: "calendar"; date: string; entry: HistoryEntry }
  | { kind: "arbox"; date: string; className: string | null };

export interface TrainingsOverview {
  next: HistoryEntry | null;
  /** Bookings after the next one. */
  moreBooked: number;
  /** Newest first. */
  past: PastTraining[];
}

/**
 * The overview's trainings: the nearest booking apart, and the latest of what
 * already happened from the calendar and from Arbox. An Arbox entrance on a day
 * the calendar has the trainee training is the same training, shown once.
 */
export function trainingsOverview(
  entries: readonly HistoryEntry[],
  entrances: readonly ArboxEntrance[],
  count: number,
): TrainingsOverview {
  const upcoming = entries
    .filter((e) => e.status === "upcoming")
    .sort((a, b) => `${a.schedule_date} ${a.start_time}`.localeCompare(`${b.schedule_date} ${b.start_time}`));
  const calendar = entries.filter((e) => e.status !== "upcoming");
  const trainedDays = new Set(calendar.filter((e) => e.status === "attended").map((e) => e.schedule_date));
  const past = [
    ...calendar.map((entry): PastTraining => ({ kind: "calendar", date: entry.schedule_date, entry })),
    ...entrances
      .filter((entrance) => !trainedDays.has(entrance.date))
      .map(({ date, className }): PastTraining => ({ kind: "arbox", date, className })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return { next: upcoming[0] ?? null, moreBooked: Math.max(0, upcoming.length - 1), past: past.slice(0, count) };
}

const counted = (count: number, one: string, many: string) => (count === 0 ? null : count === 1 ? one : `${count} ${many}`);

/** "31 אימונים · 2 ביטולים מאוחרים", what already happened in the calendar, leaving out what is zero. */
export function trainingsLine(summary: HistorySummary): string {
  return [
    counted(summary.attended, "אימון אחד", "אימונים"),
    counted(summary.lateCancel, "ביטול מאוחר אחד", "ביטולים מאוחרים"),
    counted(summary.cancelled + summary.removed, "ביטול אחד", "ביטולים"),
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
