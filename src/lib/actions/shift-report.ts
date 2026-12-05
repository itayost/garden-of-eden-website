"use server";

import { createClient } from "@/lib/supabase/server";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { shiftReportSchema } from "@/lib/validations/shift-report";
import { formToColumns } from "@/lib/shift-report/report-columns";
import { saveRefusal, type ReportProblem } from "@/lib/shift-report/steps";
import { israelToday } from "@/lib/utils/tasks";

export type SaveShiftReportCode = "signed_out" | "forbidden" | "invalid" | "out_of_window" | "failed";

export type SaveShiftReportResult =
  | { success: true }
  | { success: false; code: SaveShiftReportCode; message: string; problems?: ReportProblem[] };

const FAILED = "לא הצלחנו לשמור את הדוח. הוא שמור כטיוטה במכשיר, נסו שוב בעוד רגע.";

/**
 * Files the coach's own Shift report for one day (insert or update on
 * trainer_id, report_date). Every rule the form checks is checked again here,
 * and the day must be in the report window by the server's clock.
 */
export async function saveShiftReportAction(input: unknown): Promise<SaveShiftReportResult> {
  const { error: authError, user, profile } = await verifyAdminOrTrainer();
  if (authError !== null) {
    return authError === "לא מחובר"
      ? { success: false, code: "signed_out", message: "החיבור למערכת פג. צריך להתחבר שוב. הדוח שמור כטיוטה במכשיר." }
      : { success: false, code: "forbidden", message: "רק מאמנים ומנהלים יכולים לשלוח דוח סוף אימון." };
  }

  const parsed = shiftReportSchema.safeParse(input);
  if (!parsed.success) {
    const tooLong = parsed.error.issues.some((issue) => issue.code === "too_big");
    return {
      success: false,
      code: "invalid",
      message: tooLong ? "אחד הטקסטים ארוך מדי (עד 2,000 תווים)." : "הדוח לא תקין. רעננו את הדף ונסו שוב.",
    };
  }
  const form = parsed.data;

  const refusal = saveRefusal(form, israelToday());
  if (refusal) return { success: false, ...refusal };

  const supabase = await createClient();

  // A toggle still on, and an exception text left as shown, keep what an
  // earlier version of the report wrote for each trainee.
  const { data: previous, error: readError } = await supabase
    .from("trainer_shift_reports")
    .select(
      "new_trainees_per_trainee, achievements_per_trainee, video_feedback_per_trainee, injuries_per_trainee, discipline_per_trainee, mental_state_per_trainee",
    )
    .eq("trainer_id", user.id)
    .eq("report_date", form.report_date)
    .maybeSingle();
  if (readError) {
    console.error("Read shift report before save error:", readError);
    return { success: false, code: "failed", message: FAILED };
  }

  const { error } = await supabase.from("trainer_shift_reports").upsert(
    {
      trainer_id: user.id,
      trainer_name: profile.full_name || "מאמן",
      ...formToColumns(form, previous ?? {}),
    },
    { onConflict: "trainer_id,report_date" },
  );
  if (error) {
    console.error("Save shift report error:", error);
    if (error.code === "42501") {
      return { success: false, code: "forbidden", message: "אין הרשאה לשמור את הדוח הזה." };
    }
    if (error.code === "23514") {
      return { success: false, code: "invalid", message: "הדוח לא עבר את בדיקות המערכת. בדקו את כוכבי האימון ונסו שוב." };
    }
    return { success: false, code: "failed", message: FAILED };
  }
  return { success: true };
}
