/**
 * The calendar Roster rows of many Trainees over one date range, through the
 * service role, each marked with whether it counts as a session (rowCounts()).
 */
import "server-only";

import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy, unique } from "@/lib/utils/collections";
import { must, type Db } from "./read";
import { toAttendance, type RosterRead } from "./roster-row";
import type { RosterAttendance } from "./types";

const ROSTER_SELECT =
  "id, trainee_id, slot_id, cancelled_at, late_cancel, removed_at, slot:daily_schedule_slots!inner(schedule_date, start_time, focus_he, called_off_at, trainers:daily_schedule_slot_trainers(trainer_name, order_index))";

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
  return byTrainee(rows);
}

function byTrainee(rows: readonly RosterRead[]): Map<string, RosterAttendance[]> {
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

/**
 * Every linked Roster row on a Slot dated `from` to `to`, whoever the Trainee,
 * by Trainee, in date and time order: the by-date sibling of
 * loadRosterAttendance(), for a rule that looks at every Trainee at once.
 */
export async function loadRosterAttendanceBetween(
  db: Db,
  from: string,
  to: string,
): Promise<Map<string, RosterAttendance[]>> {
  const rows: RosterRead[] = must(
    "daily_schedule_slot_trainees",
    await readAllPages(() =>
      db
        .from("daily_schedule_slot_trainees")
        .select(ROSTER_SELECT)
        .not("trainee_id", "is", null)
        .gte("slot.schedule_date", from)
        .lte("slot.schedule_date", to)
        .order("id"),
    ),
  );
  return byTrainee(rows);
}
