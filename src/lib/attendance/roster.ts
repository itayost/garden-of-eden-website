/**
 * The calendar Roster rows of many Trainees over one date range, through the
 * service role, each marked with whether it counts as a session (rowCounts()).
 */
import "server-only";

import { rowCounts } from "@/lib/schedule/booking-rules";
import { readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy, unique } from "@/lib/utils/collections";
import { must, type Db } from "./read";
import type { RosterAttendance } from "./types";

const ROSTER_SELECT =
  "id, trainee_id, slot_id, cancelled_at, late_cancel, removed_at, slot:daily_schedule_slots!inner(schedule_date, start_time, focus_he, called_off_at, trainers:daily_schedule_slot_trainers(trainer_name, order_index))";

interface RosterRead {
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

function firstWord(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

function toAttendance(raw: RosterRead): RosterAttendance {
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
    trainerFirstNames: trainers.map((t) => firstWord(t.trainer_name)).filter((name) => name !== ""),
  };
}

function byDateAndTime(a: RosterAttendance, b: RosterAttendance): number {
  return a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
}

/**
 * Every linked Roster row of these Trainees on a Slot dated `from` to `to`,
 * by Trainee, in date and time order. Rows typed with no account are left out.
 */
export async function loadRosterAttendance(
  db: Db,
  traineeIds: readonly string[],
  from: string,
  to: string,
): Promise<Map<string, RosterAttendance[]>> {
  const rows: RosterRead[] = must(
    "daily_schedule_slot_trainees",
    await readInChunks(unique(traineeIds), "trainee_id", () =>
      db
        .from("daily_schedule_slot_trainees")
        .select(ROSTER_SELECT)
        .gte("slot.schedule_date", from)
        .lte("slot.schedule_date", to)
        .order("id"),
    ),
  );
  const linked = rows.flatMap((raw) =>
    raw.trainee_id === null ? [] : [{ traineeId: raw.trainee_id, row: toAttendance(raw) }],
  );
  return new Map(
    [...groupBy(linked, (item) => item.traineeId)].map(([traineeId, items]) => [
      traineeId,
      items.map((item) => item.row).sort(byDateAndTime),
    ]),
  );
}
