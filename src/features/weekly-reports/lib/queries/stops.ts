/**
 * The Trainees whose Weekly report was stopped at the family's request, and
 * what a stop does to a report still waiting. The table comes from migration
 * 20261222170000_weekly_report_stops.sql; until `npm run db:types` runs after
 * it, the reads go through `typedFrom()`. Service role only.
 */
import "server-only";

import { typedFrom } from "@/lib/supabase/helpers";
import { readAllPages } from "@/lib/supabase/in-chunks";
import { STOPPED_SKIP } from "../delivery";
import { must, type Db } from "./read";
import { holdReasonsOf } from "./stored";

const stopsTable = (db: Db) => typedFrom(db, "weekly_report_stops");

/** Every stopped Trainee. A failed read throws, so a stop is never missed in silence. */
export async function loadStoppedTrainees(db: Db): Promise<Set<string>> {
  const rows = must(
    "weekly_report_stops",
    await readAllPages<{ trainee_id: string }>(() => stopsTable(db).select("trainee_id").order("trainee_id")),
  );
  return new Set(rows.map((row) => row.trainee_id));
}

export async function isReportStopped(db: Db, traineeId: string): Promise<boolean> {
  const { data, error } = await stopsTable(db).select("trainee_id").eq("trainee_id", traineeId).maybeSingle();
  if (error) throw new Error(`weekly_report_stops read failed: ${error.message}`);
  return data !== null;
}

/**
 * Records the stop, then closes what still waits to go out. In this order: once
 * the stop is stored, a send that runs meanwhile already leaves the Trainee out.
 */
export async function stopReports(db: Db, traineeId: string, staffId: string): Promise<void> {
  const { error } = await stopsTable(db).upsert(
    { trainee_id: traineeId, stopped_by: staffId },
    { onConflict: "trainee_id", ignoreDuplicates: true },
  );
  if (error) throw new Error(`weekly_report_stops insert failed: ${error.message}`);

  const { error: closeError } = await db
    .from("weekly_reports")
    .update({ status: "not_sent", parent_skip_reason: STOPPED_SKIP })
    .eq("trainee_id", traineeId)
    .in("status", ["pending", "held", "approved"]);
  if (closeError) throw new Error(`weekly_reports close failed: ${closeError.message}`);
}

/**
 * Ends the stop. A report of `weekStart` that the stop closed goes back to the
 * queue, to be approved again; "התגעגענו" and earlier weeks stay closed.
 * The stop itself goes last: a try that fails before it leaves the Trainee
 * stopped, so staff see it and press again.
 */
export async function resumeReports(db: Db, traineeId: string, weekStart: string): Promise<void> {
  const closed = must(
    "weekly_reports",
    await db
      .from("weekly_reports")
      .select("id, hold_reasons")
      .eq("trainee_id", traineeId)
      .eq("week_start", weekStart)
      .eq("kind", "report")
      .eq("status", "not_sent")
      .eq("parent_skip_reason", STOPPED_SKIP)
      .maybeSingle(),
  );
  if (closed !== null) {
    const { error: reopenError } = await db
      .from("weekly_reports")
      .update({
        status: holdReasonsOf(closed.hold_reasons).length > 0 ? "held" : "pending",
        parent_skip_reason: null,
        approved_by: null,
        approved_at: null,
      })
      .eq("id", closed.id)
      .eq("status", "not_sent");
    if (reopenError) throw new Error(`weekly_reports reopen failed: ${reopenError.message}`);
  }

  const { error } = await stopsTable(db).delete().eq("trainee_id", traineeId);
  if (error) throw new Error(`weekly_report_stops delete failed: ${error.message}`);
}
