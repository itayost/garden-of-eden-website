"use server";

import { upsertSessionAction } from "@/lib/actions/training-sessions";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { copyWeekPlan, isOnlineWorkout, trainingWeekDates } from "@/lib/schedule/training-week";
import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { addDays } from "@/lib/utils/iso-date";
import { rowsToExerciseInput, sessionToBuilderRows } from "@/lib/utils/session-import";
import { readBlocks } from "@/lib/workouts/blocks";
import { isValidDateString, isValidUUID } from "@/lib/validations/common";
import { SESSION_SELECT_WITH_EXERCISES, type TrainingSession } from "@/types/training-session";

type CopyWeekResult = { success: true; copied: number } | { error: string };

/**
 * "העתק מהשבוע הקודם" (online track, stage 3): builds the week of `day`
 * from the week before, each slotless session on the same weekday, through
 * upsertSessionAction, so every copy is saved, checked and stamped like one
 * the coach built by hand. A day that already has a session is left alone
 * (copyWeekPlan()). Staff in the trainee's scope only.
 */
export async function copyWeekAction(
  traineeId: string,
  day: string,
  /** The builder holds unsaved rows for `day`: it is not filled, so they are not replaced. */
  keepOpenDay = false,
): Promise<CopyWeekResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(traineeId)) return { error: "מזהה מתאמן לא תקין" };
  if (!isValidDateString(day)) return { error: "תאריך לא תקין" };
  const scopeError = await assertTraineeInScope(traineeId);
  if (scopeError) return { error: scopeError };

  const week = trainingWeekDates(day);
  const supabase = await createClient();
  const { data, error } = await typedFrom(supabase, "training_sessions")
    .select(SESSION_SELECT_WITH_EXERCISES)
    .eq("trainee_id", traineeId)
    .gte("session_date", addDays(week[0], -7))
    .lte("session_date", week[6]);
  if (error) {
    console.error("copyWeekAction read failed:", error);
    return { error: "שגיאה בטעינת השבוע הקודם" };
  }

  const sessions = (data ?? []) as TrainingSession[];
  // Only an online (slotless) session fills a day: a hybrid trainee's
  // calendar session on the same day does not stop the online copy.
  const built = [
    ...sessions.filter((s) => isOnlineWorkout(s) && week.includes(s.session_date)).map((s) => s.session_date),
    ...(keepOpenDay ? [day] : []),
  ];
  // An empty session has nothing to copy, and the save would refuse it.
  const sources = sessions.filter((s) => s.exercises.length > 0);
  const plan = copyWeekPlan(sources, day, built);
  if (plan.length === 0) return { success: true, copied: 0 };

  const byId = new Map(sources.map((s) => [s.id, s]));
  const results = await Promise.all(
    plan.map(({ sourceId, date }) => {
      const source = byId.get(sourceId)!;
      return upsertSessionAction({
        traineeId,
        sessionDate: date,
        slotId: null,
        notes: source.notes_he ?? undefined,
        blocks: readBlocks(source.blocks),
        exercises: rowsToExerciseInput(sessionToBuilderRows(source)),
      });
    }),
  );
  const failures = results.filter((r) => "error" in r);
  if (failures.length > 0) {
    console.error("copyWeekAction: some days failed", failures);
    return { error: `הועתקו ${plan.length - failures.length} ימים, ${failures.length} נכשלו. נסו שוב` };
  }
  return { success: true, copied: plan.length };
}
