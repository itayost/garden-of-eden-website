import "server-only";

import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import type { StaffTask } from "../types";
import { autoEndedTask, shiftReportTask } from "../rules/personal";
import {
  lookbackStart,
  missingReportDays,
  teamReportRows,
  unreviewedAutoEnded,
  type ReportRow,
  type ShiftRow,
  type TeamReportRow,
} from "../rules/shift-reports";
import { rowsOrThrow, sinceIsraelDay, type Db } from "./db";

const SHIFT_COLUMNS = "id, trainer_id, trainer_name, start_time, end_time, auto_ended";

/** The viewer's missing shift reports and the shifts the system closed for them. */
export async function myShiftTasks(db: Db, userId: string, today: string): Promise<StaffTask[]> {
  const from = lookbackStart(today);
  const [shifts, reports] = await Promise.all([
    db
      .from("trainer_shifts")
      .select(SHIFT_COLUMNS)
      .eq("trainer_id", userId)
      .gte("start_time", sinceIsraelDay(from))
      .order("start_time")
      .then((r) => rowsOrThrow<ShiftRow>(r, "shifts")),
    db
      .from("trainer_shift_reports")
      .select("trainer_id, report_date")
      .eq("trainer_id", userId)
      .gte("report_date", from)
      .then((r) => rowsOrThrow<ReportRow>(r, "shift reports")),
  ]);

  const autoEnded = shifts.filter((s) => s.auto_ended === true).map((s) => s.id);
  const requested =
    autoEnded.length === 0
      ? []
      : await db
          .from("shift_change_requests")
          .select("target_shift_id")
          .in("target_shift_id", autoEnded)
          .then((r) => rowsOrThrow<{ target_shift_id: string | null }>(r, "change requests"));
  const requestedIds = new Set(requested.flatMap((r) => (r.target_shift_id ? [r.target_shift_id] : [])));

  return [
    ...shiftReportTask(missingReportDays(shifts, reports, today), today),
    ...autoEndedTask(unreviewedAutoEnded(shifts, requestedIds, today), today),
  ];
}

/** Worked and reported days per trainer in the window, for shifts in the given branches (null: every branch). */
export async function teamReports(db: Db, branchIds: readonly string[] | null, today: string): Promise<TeamReportRow[]> {
  const from = lookbackStart(today);
  const { data: shifts, error } = await readInChunks<ShiftRow>(branchIds, "branch_id", () =>
    db.from("trainer_shifts").select(SHIFT_COLUMNS).gte("start_time", sinceIsraelDay(from)).order("id"),
  );
  if (error) throw new Error(`team shifts: ${error.message}`);
  const trainerIds = [...new Set(shifts.map((s) => s.trainer_id))];
  if (trainerIds.length === 0) return [];
  const { data: reports, error: reportError } = await readAllPages<ReportRow>(() =>
    db
      .from("trainer_shift_reports")
      .select("trainer_id, report_date")
      .in("trainer_id", trainerIds)
      .gte("report_date", from)
      .order("id"),
  );
  if (reportError) throw new Error(`team reports: ${reportError.message}`);
  return teamReportRows(shifts, reports, today);
}
