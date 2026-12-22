import type { BuiltSession } from "@/features/training-history/lib/queries";
import type { ArboxEntrance } from "@/lib/attendance/types";
import { RECENT_WINDOW_DAYS } from "@/lib/attendance/recent";
import { HEBREW_MONTHS } from "@/lib/constants/hebrew-months";
import type { HistoryEntry, HistoryStatus } from "@/lib/schedule/training-history";
import { addDays } from "@/lib/utils/iso-date";
import type { ChipTone } from "../components/PlayerCard";

/**
 * A training that already happened: a calendar row, an entrance Arbox
 * recorded, or an online workout. `sessionId` is the built session whose
 * exercises the row can open, null when none was built.
 */
export type PastTraining =
  | { kind: "calendar"; id: string; date: string; entry: HistoryEntry; sessionId: string | null }
  | { kind: "arbox"; id: string; date: string; className: string | null }
  | { kind: "online"; id: string; date: string; done: boolean; sessionId: string | null };

export interface TrainingSources {
  entries: readonly HistoryEntry[];
  entrances?: readonly ArboxEntrance[];
  sessions?: readonly BuiltSession[];
  /** Sessions with no Slot are online workouts only for a trainee who trains online. */
  trainsOnline?: boolean;
  today: string;
}

const byStart = (a: HistoryEntry, b: HistoryEntry) =>
  `${a.schedule_date} ${a.start_time}`.localeCompare(`${b.schedule_date} ${b.start_time}`);

/** Bookings that have not started yet, the nearest first. */
export function upcomingTrainings(entries: readonly HistoryEntry[]): HistoryEntry[] {
  return entries.filter((e) => e.status === "upcoming").sort(byStart);
}

/**
 * Everything that already happened, newest first. An Arbox entrance on a day
 * the calendar has the trainee training is the same training, listed once. An
 * online workout not done yet is listed from the day after its own.
 */
export function pastTrainings({
  entries,
  entrances = [],
  sessions = [],
  trainsOnline = false,
  today,
}: TrainingSources): PastTraining[] {
  const calendar = entries.filter((e) => e.status !== "upcoming");
  const trainedDays = new Set(calendar.filter((e) => e.status === "attended").map((e) => e.schedule_date));
  const opens = (session: BuiltSession) => (session.exerciseCount > 0 ? session.id : null);
  const bySlot = new Map(sessions.filter((s) => s.slotId !== null).map((s) => [s.slotId, opens(s)]));
  const online = trainsOnline ? sessions.filter((s) => s.slotId === null && (s.done || s.date < today)) : [];
  return [
    ...calendar.map((entry): PastTraining => ({
      kind: "calendar",
      id: entry.id,
      date: entry.schedule_date,
      entry,
      sessionId: bySlot.get(entry.slot_id) ?? null,
    })),
    ...entrances
      .filter((entrance) => !trainedDays.has(entrance.date))
      .map(({ date, className }, i): PastTraining => ({ kind: "arbox", id: `arbox-${date}-${i}`, date, className })),
    ...online.map((s): PastTraining => ({ kind: "online", id: s.id, date: s.date, done: s.done, sessionId: opens(s) })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

/** Whether the trainee trained: a cancelled row or an online workout left undone is not a training. */
export function wasTrained(training: PastTraining): boolean {
  if (training.kind === "arbox") return true;
  return training.kind === "online" ? training.done : training.entry.status === "attended";
}

/** The last day the trainee trained, or null. */
export function lastTrainedDay(past: readonly PastTraining[]): string | null {
  return past.find(wasTrained)?.date ?? null;
}

/** Calendar rows that used no session, which the history's switch hides; a late cancel used one. */
const NOT_CHARGED: readonly HistoryStatus[] = ["cancelled", "removed", "called_off"];

export function isUnchargedCancel(training: PastTraining): boolean {
  return training.kind === "calendar" && NOT_CHARGED.includes(training.entry.status);
}

export interface TrainingStat {
  key: string;
  value: number;
  /** Beside the number: "ביטולים מאוחרים", or "ביטול מאוחר" for one. */
  label: string;
  /** The count in words: "2 ביטולים מאוחרים", or "ביטול מאוחר אחד". */
  text: string;
}

/** The counts of what happened, leaving out what is zero. */
export function trainingStats(past: readonly PastTraining[]): TrainingStat[] {
  const withStatus = (...statuses: HistoryStatus[]) =>
    past.filter((t) => t.kind === "calendar" && statuses.includes(t.entry.status)).length;
  const stat = (key: string, value: number, one: string, oneText: string, many: string): TrainingStat => ({
    key,
    value,
    label: value === 1 ? one : many,
    text: value === 1 ? oneText : `${value} ${many}`,
  });
  const inArbox = `ב-Arbox ב-${RECENT_WINDOW_DAYS} הימים האחרונים`;
  return [
    stat("attended", withStatus("attended"), "אימון", "אימון אחד", "אימונים"),
    stat(
      "online",
      past.filter((t) => t.kind === "online" && t.done).length,
      "אימון אונליין שבוצע",
      "אימון אונליין אחד שבוצע",
      "אימוני אונליין שבוצעו",
    ),
    stat(
      "arbox",
      past.filter((t) => t.kind === "arbox").length,
      `כניסה ${inArbox}`,
      `כניסה אחת ${inArbox}`,
      `כניסות ${inArbox}`,
    ),
    stat("late", withStatus("late_cancel"), "ביטול מאוחר", "ביטול מאוחר אחד", "ביטולים מאוחרים"),
    stat("cancelled", withStatus("cancelled", "removed"), "ביטול", "ביטול אחד", "ביטולים"),
  ].filter((s) => s.value > 0);
}

/** The same counts as one line: "31 אימונים · 2 ביטולים מאוחרים". */
export function trainingsLine(past: readonly PastTraining[]): string {
  return trainingStats(past)
    .map(({ text }) => text)
    .join(" · ");
}

/** Whether Arbox was read for this trainee; "none" when they are not in it. */
export type ArboxState = "none" | "read" | "failed";

/**
 * The first month ("2026-11") whose trainings are all known, so its count can
 * be shown: Arbox is read only RECENT_WINDOW_DAYS back, so for its members the
 * month that window starts in, and those before, are partial. Null when Arbox
 * could not be read and no month is sure.
 */
export function firstFullMonth(arbox: ArboxState, today: string): string | null {
  if (arbox === "failed") return null;
  if (arbox === "none") return "0000-00";
  const windowStart = addDays(today, -(RECENT_WINDOW_DAYS - 1));
  if (windowStart.endsWith("-01")) return windowStart.slice(0, 7);
  return addDays(`${windowStart.slice(0, 7)}-01`, 31).slice(0, 7);
}

export interface TrainingMonth {
  key: string;
  label: string;
  /** Trainings done that month. */
  trained: number;
  trainings: PastTraining[];
}

/** The history by month, newest first. */
export function trainingMonths(past: readonly PastTraining[]): TrainingMonth[] {
  const keys = [...new Set(past.map((t) => t.date.slice(0, 7)))];
  return keys.map((key) => {
    const [year, month] = key.split("-");
    const trainings = past.filter((t) => t.date.startsWith(key));
    return {
      key,
      label: `${HEBREW_MONTHS[Number(month) - 1] ?? month} ${year}`,
      trained: trainings.filter(wasTrained).length,
      trainings,
    };
  });
}

/** The newest months that hold at least `rows` rows together: a month is never cut. */
export function wholeMonths(months: readonly TrainingMonth[], rows: number): TrainingMonth[] {
  return months.filter((_, i) => months.slice(0, i).reduce((sum, m) => sum + m.trainings.length, 0) < rows);
}

const HISTORY_STATUS_CHIPS: Record<HistoryStatus, { label: string; tone: ChipTone }> = {
  attended: { label: "התאמן", tone: "done" },
  late_cancel: { label: "ביטול מאוחר", tone: "danger" },
  cancelled: { label: "בוטל", tone: "neutral" },
  removed: { label: "הוסר", tone: "neutral" },
  called_off: { label: "האימון בוטל", tone: "neutral" },
  upcoming: { label: "עתידי", tone: "neutral" },
};

export function trainingChip(training: PastTraining): { label: string; tone: ChipTone } {
  if (training.kind === "online") return training.done ? { label: "בוצע", tone: "done" } : { label: "לא בוצע", tone: "neutral" };
  return HISTORY_STATUS_CHIPS[training.kind === "calendar" ? training.entry.status : "attended"];
}
