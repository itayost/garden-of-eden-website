/**
 * The nightly level job: counts the finished weeks not yet counted, writes
 * their training points to the ledger, moves each Trainee's streak and
 * refreshes the week in progress. Service role only.
 *
 * Order of writes: ledger rows (a repeated row is ignored by its unique key),
 * then statuses (which say how far each Trainee was counted), then the
 * finished weeks. A run that stops between them is finished by the next one
 * without counting anything twice.
 */
import "server-only";

import type { Db } from "@/lib/attendance/read";
import { chunk } from "@/lib/supabase/in-chunks";
import { addDays } from "@/lib/utils/iso-date";
import { isValidDateString } from "@/lib/validations/common";
import { loadJobInput, lastFinishedWeek } from "../queries/job-input";
import { pointsTable, statusTable, weeksTable } from "../queries/tables";
import { planLevelRun } from "../run-plan";
import { POINTS_FROM_WEEK } from "../week-points";
import { completedWeeks, weekStartOf } from "../week-tally";

/** Weeks counted in one run at most; a longer backlog is finished on the next nights. */
const MAX_WEEKS_PER_RUN = 6;
const WRITE_CHUNK = 500;

export interface LevelRunResult {
  weeks: string[];
  trainees: number;
  pointsRows: number;
}

async function writeAll(label: string, rows: readonly object[], write: (slice: object[]) => PromiseLike<{ error: { message: string } | null }>) {
  for (const slice of chunk(rows, WRITE_CHUNK)) {
    const { error } = await write(slice);
    if (error) throw new Error(`Player levels: ${label} write failed: ${error.message}`);
  }
}

export async function runLevels(db: Db, today: string): Promise<LevelRunResult> {
  if (!isValidDateString(today)) throw new Error(`Player levels: not a day: ${today}`);
  const currentWeek = weekStartOf(today);
  if (currentWeek < POINTS_FROM_WEEK) return { weeks: [], trainees: 0, pointsRows: 0 };

  const last = await lastFinishedWeek(db);
  const first = last === null ? POINTS_FROM_WEEK : addDays(last, 7);
  const weeks = completedWeeks(first, today, MAX_WEEKS_PER_RUN);
  const input = await loadJobInput(db, weeks[0] ?? currentWeek, today);
  const plan = planLevelRun({ ...input, weeks, currentWeek });

  await writeAll("player_points", plan.points, (slice) =>
    pointsTable(db).upsert(slice, { onConflict: "trainee_id,kind,source", ignoreDuplicates: true }),
  );
  await writeAll("player_level_status", plan.statuses, (slice) =>
    statusTable(db).upsert(slice, { onConflict: "trainee_id" }),
  );
  await writeAll("player_level_weeks", plan.weeks, (slice) =>
    weeksTable(db).upsert(slice, { onConflict: "week_start", ignoreDuplicates: true }),
  );
  return { weeks, trainees: input.traineeIds.length, pointsRows: plan.points.length };
}
