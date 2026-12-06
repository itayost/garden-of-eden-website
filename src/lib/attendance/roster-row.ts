/**
 * One calendar Roster row as attendance: pure, so the counting rule every
 * attendance reader shares is pinned by tests.
 */
import { rowCounts } from "@/lib/schedule/booking-rules";
import { firstWord } from "@/lib/utils/profile";
import type { RosterAttendance } from "./types";

/** A Roster row as roster.ts reads it, with its Slot and the Slot's trainers. */
export interface RosterRead {
  trainee_id: string | null;
  slot_id: string;
  cancelled_at: string | null;
  late_cancel: boolean;
  removed_at: string | null;
  slot: {
    schedule_date: string;
    start_time: string;
    focus_he: string | null;
    called_off_at: string | null;
    trainers: { trainer_name: string; order_index: number }[];
  };
}

/**
 * Whether a Roster row is a training the Trainee came to: charged and not a
 * late cancel (a late cancel is charged, but the Trainee did not come).
 */
export const attended = (row: RosterAttendance): boolean => row.counts && !row.lateCancel;

/**
 * The row as attendance: `counts` is rowCounts() and never true for a recorded
 * removal; the trainers in the Slot's order, by their first word.
 */
export function toAttendance(raw: RosterRead): RosterAttendance {
  const trainers = [...raw.slot.trainers].sort((a, b) => a.order_index - b.order_index);
  // A recorded removal carries a non-late cancelled_at, so rowCounts() already
  // says false; the explicit check keeps that true if the rule ever changes.
  const counts =
    raw.removed_at === null &&
    rowCounts({
      cancelled_at: raw.cancelled_at,
      late_cancel: raw.late_cancel,
      called_off: raw.slot.called_off_at !== null,
    });
  return {
    date: raw.slot.schedule_date,
    startTime: raw.slot.start_time,
    focus: raw.slot.focus_he,
    slotId: raw.slot_id,
    counts,
    lateCancel: raw.late_cancel,
    calledOff: raw.slot.called_off_at !== null && raw.cancelled_at === null && raw.removed_at === null,
    trainerFirstNames: trainers.map((t) => firstWord(t.trainer_name)).filter((name) => name !== ""),
  };
}
