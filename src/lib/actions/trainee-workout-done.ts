"use server";

import { revalidatePath } from "next/cache";

import { waitingForDoctor } from "@/features/online-intake/lib/queries";
import { DOCTOR_HOLD_MESSAGE, WEEK_CLOSED_MESSAGE, mayLogSession } from "@/lib/schedule/training-week";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/current-user";
import { typedFrom } from "@/lib/supabase/helpers";
import { createClient } from "@/lib/supabase/server";
import { israelToday } from "@/lib/utils/tasks";
import { isValidUUID } from "@/lib/validations/common";
import { finishSessionSchema, type FinishSessionInput } from "@/lib/validations/session-summary";
import { oneTapMeasures, type PlannedTarget } from "@/lib/workouts/planned-log";
import type { EquipmentProfile } from "@/types/equipment";

/**
 * The two quick acts of the trainee's workout page: "בוצע" in one tap, and the
 * summary that ends the workout. Reads run on the caller's own client, so RLS
 * shows only their sessions.
 */

type DoneResult = { success: true } | { error: string };

/** 23505: the row is there already. */
const isDuplicate = (error: { code?: string } | null) => error?.code === "23505";

/**
 * Logs one exercise as the coach wrote it. The numbers are read from the
 * target here, never sent by the page. An exercise already logged stays as it
 * was: a second tap must not overwrite what the trainee typed.
 */
export async function logAsPlannedAction(sessionExerciseId: string): Promise<DoneResult> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { error: "לא מחובר" };
  if (!isValidUUID(sessionExerciseId)) return { error: "מזהה תרגיל לא תקין" };

  const [held, { data, error: readError }] = await Promise.all([
    waitingForDoctor(user.id),
    typedFrom(supabase, "training_session_exercises")
      .select(
        "id, exercise_id, target_sets, target_reps_he, target_load_he, target_reps, target_weight_kg, target_duration_seconds, target_distance_m, session:training_sessions!inner(trainee_id, session_date), exercise:workout_exercises(equipment_id, equipment_ref:equipment(tracks_weight, tracks_reps, tracks_duration, tracks_distance))",
      )
      .eq("id", sessionExerciseId)
      .eq("session.trainee_id", user.id)
      .maybeSingle(),
  ]);
  if (held) return { error: DOCTOR_HOLD_MESSAGE };
  if (readError) {
    console.error("Read planned exercise error:", readError);
    return { error: "שגיאה בשמירת הרישום" };
  }
  const row = data as
    | (PlannedTarget & {
        exercise_id: string;
        session: { session_date: string };
        exercise: { equipment_id: string | null; equipment_ref: EquipmentProfile | null } | null;
      })
    | null;
  if (!row) return { error: "התרגיל לא נמצא באימון שלך" };
  if (!mayLogSession(row.session.session_date, israelToday())) return { error: WEEK_CLOSED_MESSAGE };

  const measures = oneTapMeasures(row, row.exercise?.equipment_ref ?? null);
  if (!measures) return { error: "חסרים מספרים בתרגיל הזה, רעננו את הדף ורשמו מה עשיתם" };

  const { error } = await typedFrom(supabase, "exercise_logs").insert({
    trainee_id: user.id,
    exercise_id: row.exercise_id,
    session_exercise_id: sessionExerciseId,
    equipment_id: row.exercise?.equipment_id ?? null,
    ...measures,
    as_planned: true,
  });
  if (error && !isDuplicate(error)) {
    console.error("Log as planned error:", error);
    return { error: "שגיאה בשמירת הרישום" };
  }

  revalidatePath("/dashboard/workout");
  return { success: true };
}

/**
 * Ends the caller's own workout: files the summary as their post-workout form
 * and marks the session complete.
 *
 * The form is filed first, so a completed session always has its summary; a
 * second try finds it there (one a session) and goes on. The completion runs
 * through the admin client because trainees deliberately have no UPDATE policy
 * on training_sessions: RLS cannot restrict columns, and a general write could
 * alter built_by or the targets.
 */
export async function finishSessionAction(input: FinishSessionInput): Promise<DoneResult> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { error: "לא מחובר" };

  const parsed = finishSessionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "אימות נתונים נכשל" };
  const { sessionId, difficulty, satisfaction, minutes, comment } = parsed.data;

  const [{ data: session }, { data: profile }, held] = await Promise.all([
    typedFrom(supabase, "training_sessions")
      .select("id, session_date, built_by, completed_at, exercises:training_session_exercises(id, logs:exercise_logs(id))")
      .eq("id", sessionId)
      .eq("trainee_id", user.id)
      .maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    waitingForDoctor(user.id),
  ]);

  if (!session) return { error: "האימון לא נמצא" };
  if (session.completed_at) return { success: true };
  if (held) return { error: DOCTOR_HOLD_MESSAGE };
  if (!mayLogSession(session.session_date, israelToday())) return { error: WEEK_CLOSED_MESSAGE };

  // Completion means every exercise has a log: enforced here, not just by
  // the disabled button, or a direct call could show staff a completed
  // session with nothing done.
  const exercises = (session.exercises ?? []) as { id: string; logs: { id: string }[] }[];
  const unlogged = exercises.filter((exercise) => exercise.logs.length === 0);
  if (exercises.length === 0 || unlogged.length > 0) {
    return { error: `נשארו ${unlogged.length || exercises.length} תרגילים ללא רישום` };
  }

  const { error: formError } = await typedFrom(supabase, "post_workout_forms").insert({
    user_id: user.id,
    full_name: profile?.full_name || "לא צוין",
    training_date: session.session_date,
    trainer_id: session.built_by,
    difficulty_level: difficulty,
    satisfaction_level: satisfaction,
    duration_minutes: minutes,
    comments: comment,
    session_id: sessionId,
  });
  if (formError && !isDuplicate(formError)) {
    console.error("File workout summary error:", formError);
    return { error: "שגיאה בשליחת הסיכום" };
  }

  const { error } = await typedFrom(createAdminClient(), "training_sessions")
    .update({ completed_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("trainee_id", user.id);
  if (error) {
    console.error("Complete session error:", error);
    return { error: "שגיאה בסיום האימון" };
  }

  revalidatePath("/dashboard/workout");
  revalidatePath("/dashboard");
  revalidatePath("/admin/schedule");
  return { success: true };
}
