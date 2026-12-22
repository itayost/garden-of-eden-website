"use server";

import { revalidatePath } from "next/cache";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { israelToday } from "@/lib/utils/tasks";
import { reportStopSchema, type ReportStopInput } from "@/lib/validations/weekly-reports";
import { revalidateWeeklyReports } from "../cache-tags";
import { isReportStopped, resumeReports, stopReports } from "../queries/stops";
import { lastCompletedWeekStart } from "../report-week";
import { actionFailure, firstIssue, staffCaller, type ActionResult } from "./staff-report";

/** Whether the Trainee's Weekly report is stopped, for the staff trainee page. */
export async function getReportStopAction(traineeId: string): Promise<{ stopped: boolean } | { error: string }> {
  const caller = await staffCaller();
  if ("error" in caller) return caller;
  const parsed = reportStopSchema.shape.traineeId.safeParse(traineeId);
  if (!parsed.success) return firstIssue(parsed.error);
  try {
    const scopeError = await assertTraineeInScope(parsed.data);
    if (scopeError) return { error: scopeError };
    return { stopped: await isReportStopped(caller.db, parsed.data) };
  } catch (error) {
    return actionFailure("read stop", error);
  }
}

/**
 * Stops the Trainee's Weekly report, or starts it again: the terms let a
 * family ask for it at any time, so any staff member of the Trainee's branch
 * records it. A report still waiting this week leaves the queue with the stop.
 */
export async function setReportStopAction(input: ReportStopInput): Promise<ActionResult> {
  const caller = await staffCaller();
  if ("error" in caller) return caller;
  const parsed = reportStopSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const { traineeId, stopped } = parsed.data;

  try {
    const scopeError = await assertTraineeInScope(traineeId);
    if (scopeError) return { error: scopeError };
    const changed = (await isReportStopped(caller.db, traineeId)) !== stopped;
    // Run even when the stop already matches: a try that failed half way left
    // this week's report as it was, and pressing again must finish it.
    if (stopped) await stopReports(caller.db, traineeId, caller.userId);
    else await resumeReports(caller.db, traineeId, lastCompletedWeekStart(israelToday()));

    if (changed) {
      const { error: logError } = await caller.db.from("activity_logs").insert({
        user_id: traineeId,
        action: "weekly_report_stop_changed",
        actor_id: caller.userId,
        actor_name: caller.actorName,
        changes: [
          { field: "weekly_report", old_value: stopped ? "נשלח" : "הופסק", new_value: stopped ? "הופסק" : "נשלח" },
        ],
      });
      if (logError) console.error("[weekly-reports] stop activity log failed:", logError.message);
    }
    revalidateWeeklyReports();
    revalidatePath(`/admin/users/${traineeId}`);
    return { success: true };
  } catch (error) {
    return actionFailure("change stop", error);
  }
}
