/**
 * The sent Weekly reports behind the player summary's fallback text. Read with
 * the service role (weekly_reports has no policies) only after the caller
 * passed verifyAdminOrTrainer and the Trainee is in their branch scope, the
 * same rule the weekly reports queue applies.
 */
import "server-only";

import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { createAdminClient } from "@/lib/supabase/admin";
import { addDays } from "@/lib/utils/iso-date";
import { firstNameOf } from "@/features/weekly-reports/lib/fill-name";
import { weeklyReportsSummary } from "./utils/weekly-report-summary";

/** A Report week runs Friday to Thursday: one named up to 6 days before `fromDate` still overlaps it. */
const WEEK_OVERLAP_DAYS = 6;

/**
 * The summary text made of the Weekly reports sent for this Trainee in weeks
 * that overlap the dates, or "" when there are none. Out of the caller's
 * scope, or on a failed read, it is "" and logged: the summary page still
 * opens, only without the fallback.
 */
export async function loadWeeklyReportsSummary(
  userId: string,
  fullName: string | null,
  fromDate: string,
  toDate: string,
): Promise<string> {
  try {
    const scopeError = await assertTraineeInScope(userId);
    if (scopeError) return "";

    const { data, error } = await createAdminClient()
      .from("weekly_reports")
      .select("week_start, parent_text, player_text")
      .eq("trainee_id", userId)
      .eq("kind", "report")
      .eq("status", "sent")
      .gte("week_start", addDays(fromDate, -WEEK_OVERLAP_DAYS))
      .lte("week_start", toDate);
    if (error) throw new Error(error.message);

    return weeklyReportsSummary(
      (data ?? []).map((row) => ({
        weekStart: row.week_start,
        parentText: row.parent_text,
        playerText: row.player_text,
      })),
      firstNameOf(fullName),
    );
  } catch (error) {
    console.error(
      "[player-report] weekly reports unavailable:",
      error instanceof Error ? error.message : error,
    );
    return "";
  }
}
