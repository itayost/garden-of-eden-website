"use server";

import { getBranchScopeAction } from "@/lib/actions/shared";
import { isInBranchScope } from "@/lib/branches/branch-scope";
import { getIsraelTime } from "@/lib/utils/israel-time";
import { israelToday } from "@/lib/utils/tasks";
import { loadBranchIdsByProfile } from "@/features/branches/lib/memberships";
import { chunk } from "@/lib/supabase/in-chunks";
import {
  approveAllSchema,
  reportIdSchema,
  type ApproveAllInput,
  type ReportIdInput,
} from "@/lib/validations/weekly-reports";
import { approveRefusal } from "../approval";
import { revalidateWeeklyReports } from "../cache-tags";
import { sendWeek } from "../jobs/send-week";
import { must, type Db } from "../queries/read";
import { holdLateSensitive } from "../queries/sensitive-recheck";
import { holdReasonsOf } from "../queries/stored";
import { sendsOnApproval } from "../report-week";
import {
  actionFailure,
  firstIssue,
  loadReportForAction,
  STALE_REPORT,
  staffCaller,
  updateIfUnchanged,
  type ActionResult,
} from "./staff-report";

const LATE_SENSITIVE = "נוספו מאז הכתיבה נתונים שמחייבים בדיקה. הדוח עוכב, פתחו אותו שוב לפני אישור.";

/** How long an approval may spend sending; what is left goes in the next send window. */
const SEND_BUDGET_MS = 60_000;

/**
 * Sends the rows an approval just approved, through the send job's own path
 * (each row claimed once, the late sensitive check, parentDelivery()), when
 * sendsOnApproval() says now is inside the hours. The approval already
 * stands: a failure here is logged and the rows stay approved for the next
 * send window. Returns how many rows went out.
 */
async function sendApproved(db: Db, reportIds: readonly string[]): Promise<number> {
  const now = new Date();
  if (reportIds.length === 0 || !sendsOnApproval(getIsraelTime(now))) return 0;
  try {
    const result = await sendWeek(db, israelToday(now), now.getTime() + SEND_BUDGET_MS, reportIds);
    return result.sent;
  } catch (error) {
    console.error("[weekly-reports] send after approval failed:", error);
    return 0;
  }
}

/**
 * אשר: one report, as the screen showed it, when no text problem stands in the
 * way and nothing sensitive about the Trainee arrived after it was written.
 * Inside sendsOnApproval()'s hours it goes out at once.
 */
export async function approveReportAction(input: ReportIdInput): Promise<ActionResult> {
  const caller = await staffCaller();
  if ("error" in caller) return caller;
  const parsed = reportIdSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);

  try {
    const report = await loadReportForAction(caller.db, parsed.data.reportId, parsed.data.version);
    if ("error" in report) return report;
    const refusal = approveRefusal(report);
    if (refusal) return { error: refusal };
    const late = await holdLateSensitive(caller.db, report.weekStart, [report]);
    if (late.size > 0) {
      revalidateWeeklyReports();
      return { error: LATE_SENSITIVE };
    }

    const updated = await updateIfUnchanged(caller.db, report, [report.status], {
      status: "approved",
      approved_by: caller.userId,
      approved_at: new Date().toISOString(),
    });
    if (!updated) return { error: STALE_REPORT };
    revalidateWeeklyReports();
    const sent = await sendApproved(caller.db, [report.id]);
    return { success: true, sent: sent > 0 };
  } catch (error) {
    return actionFailure("approve", error);
  }
}

type ApproveAllResult = { success: true; count: number; held: number; sent: number } | { error: string };

const PENDING_SELECT = "id, trainee_id, kind, status, player_text, parent_text, hold_reasons";

async function readPending(db: Db, weekStart: string, scopeIds: readonly string[] | null, branchId?: string) {
  const base = db
    .from("weekly_reports")
    .select(PENDING_SELECT)
    .eq("week_start", weekStart)
    .eq("kind", "report")
    .eq("status", "pending");
  const scoped = scopeIds === null ? base : base.overlaps("branch_ids", [...scopeIds]);
  const filtered = branchId ? scoped.contains("branch_ids", [branchId]) : scoped;
  return must("weekly_reports", await filtered.order("id")) ?? [];
}

/**
 * "אשר את כל הממתינים": every pending report of the week in the caller's
 * scope (and the branch in view) that approveRefusal() lets through. Held
 * rows are never touched: a Hold always needs a person to open the report.
 * Inside sendsOnApproval()'s hours the approved rows go out at once.
 */
export async function approveAllAction(input: ApproveAllInput): Promise<ApproveAllResult> {
  const caller = await staffCaller();
  if ("error" in caller) return caller;
  const parsed = approveAllSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const scopeResult = await getBranchScopeAction();
  if ("error" in scopeResult) return { error: scopeResult.error };
  const { scope } = scopeResult.data;

  try {
    const scopeIds = scope.kind === "all" ? null : scope.ids;
    if (scopeIds !== null && scopeIds.length === 0) return { success: true, count: 0, held: 0, sent: 0 };
    const rows = await readPending(caller.db, parsed.data.weekStart, scopeIds, parsed.data.filterBranchId);
    const approvable = rows.filter(
      (row) =>
        approveRefusal({
          kind: row.kind,
          status: row.status,
          playerText: row.player_text,
          parentText: row.parent_text,
          holdReasons: holdReasonsOf(row.hold_reasons),
        }) === null,
    );
    // The same rule as assertTraineeInScope(), read once for every row.
    const memberships =
      scope.kind === "all" ? null : await loadBranchIdsByProfile(caller.db, approvable.map((row) => row.trainee_id));
    const inScope = approvable.filter(
      (row) => memberships === null || isInBranchScope(scope, memberships.get(row.trainee_id) ?? []),
    );
    // A caution tag or sensitive entry filed after the writing holds the row
    // instead: it needs a person to open it.
    const late = await holdLateSensitive(
      caller.db,
      parsed.data.weekStart,
      inScope.map((row) => ({
        id: row.id,
        traineeId: row.trainee_id,
        status: row.status,
        holdReasons: holdReasonsOf(row.hold_reasons),
      })),
    );
    const ids = inScope.filter((row) => !late.has(row.id)).map((row) => row.id);

    const approvedAt = new Date().toISOString();
    let approvedIds: readonly string[] = [];
    for (const slice of chunk(ids)) {
      const { data, error } = await caller.db
        .from("weekly_reports")
        .update({ status: "approved", approved_by: caller.userId, approved_at: approvedAt })
        .in("id", slice)
        .eq("status", "pending")
        .select("id");
      if (error) throw new Error(error.message);
      approvedIds = [...approvedIds, ...(data ?? []).map((row) => row.id)];
    }
    if (approvedIds.length > 0 || late.size > 0) revalidateWeeklyReports();
    const sent = await sendApproved(caller.db, approvedIds);
    return { success: true, count: approvedIds.length, held: late.size, sent };
  } catch (error) {
    return actionFailure("approve all", error);
  }
}
