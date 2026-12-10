"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { israelToday } from "@/lib/utils/tasks";
import {
  exerciseLogSchema,
  type ExerciseLogInput,
} from "@/lib/validations/exercise-log";
import { isValidDateString, isValidUUID } from "@/lib/validations/common";
import {
  EQUIPMENT_PROFILE_COLUMNS,
  type EquipmentProfile,
  type ExerciseLog,
} from "@/types/equipment";
import { sortTodaySessions } from "@/lib/schedule/open-session";
import {
  SESSION_SELECT_WITH_EXERCISES,
  type TodaySession,
  type TrainingSession,
} from "@/types/training-session";
import { getCurrentUser } from "@/lib/supabase/current-user";
import { getSubject, type Subject } from "@/features/view-as/lib/subject";
import { waitingForDoctor } from "@/features/online-intake/lib/queries";
import { DOCTOR_HOLD_MESSAGE, WEEK_CLOSED_MESSAGE, mayLogSession } from "@/lib/schedule/training-week";

/**
 * Trainee-facing actions. Every query runs on the user-scoped client, so RLS
 * is the enforcement: a trainee only ever reads/writes his own rows. Staff
 * calling these acts on their own (empty) data — harmless.
 */

type MySessionsResult =
  | { success: true; data: TodaySession[] }
  | { error: string };

type LogResult = { success: true; data: ExerciseLog } | { error: string };

type CompleteResult = { success: true } | { error: string };

/**
 * The caller's sessions for today (Israel date), earliest hour first.
 *
 * Plural since a session belongs to a slot: a trainee booked into two hours
 * has two. The slot's start_time comes along because it orders the list and
 * decides which one the screen opens.
 */
export async function getMyTodaySessionsAction(): Promise<MySessionsResult> {
  const subject = await getSubject();
  if (!subject) return { error: "לא מחובר" };
  return readMySessions(subject, israelToday());
}

/**
 * The caller's sessions on one day, for the workout page's week strip
 * (online track, stage 3: ?date= opens another day), in hour order.
 */
export async function getMyDaySessionsAction(day: string): Promise<MySessionsResult> {
  const subject = await getSubject();
  if (!subject) return { error: "לא מחובר" };
  if (!isValidDateString(day)) return { error: "תאריך לא תקין" };
  return readMySessions(subject, day);
}

async function readMySessions(subject: Subject, day: string): Promise<MySessionsResult> {
  const { db: supabase, userId } = subject;

  const { data, error } = await typedFrom(supabase, "training_sessions")
    .select(`${SESSION_SELECT_WITH_EXERCISES}, slot:daily_schedule_slots(start_time)`)
    .eq("trainee_id", userId)
    .eq("session_date", day);

  if (error) {
    console.error("Get my sessions error:", error);
    return { error: "שגיאה בטעינת האימון" };
  }

  const rows = (data ?? []) as (TrainingSession & {
    slot: { start_time: string } | null;
  })[];

  const sessions = rows.map((row) => ({
    ...row,
    slotStartTime: row.slot?.start_time?.slice(0, 5) ?? null,
    exercises: [...(row.exercises ?? [])].sort(
      (a, b) => a.order_index - b.order_index,
    ),
  }));

  return { success: true, data: sortTodaySessions(sessions) };
}

/**
 * Records what the trainee did on one exercise. When a log already exists for
 * the same session exercise, it is UPDATED — one row per exercise per session,
 * and re-logging corrects the entry rather than duplicating it.
 */
export async function logExerciseAction(input: ExerciseLogInput): Promise<LogResult> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { error: "לא מחובר" };

  const validated = exerciseLogSchema.safeParse(input);
  if (!validated.success) {
    const flat = validated.error.flatten().fieldErrors;
    const firstError = Object.values(flat).flat()[0];
    return { error: firstError ?? "אימות נתונים נכשל" };
  }

  const {
    exerciseId,
    sessionExerciseId,
    equipmentId,
    sets,
    reps,
    weightKg,
    durationSeconds,
    distanceM,
    note,
  } =
    validated.data;

  // Ownership check mirroring the RLS policy: the session exercise, when
  // given, must belong to the caller's own session AND prescribe this
  // exercise, in this week. RLS enforces the same at the DB layer, with the
  // doctor hold (trainee_may_log()); checking here turns a forged or stale
  // reference into a clear Hebrew error instead of a policy violation. The
  // hold is read beside it, so a log waits one round trip, not two.
  const [held, ownedResult] = await Promise.all([
    waitingForDoctor(user.id),
    sessionExerciseId
      ? typedFrom(supabase, "training_session_exercises")
          .select("id, exercise_id, session:training_sessions!inner(trainee_id, session_date)")
          .eq("id", sessionExerciseId)
          .eq("session.trainee_id", user.id)
          .maybeSingle()
      : null,
  ]);
  if (held) return { error: DOCTOR_HOLD_MESSAGE };

  if (sessionExerciseId) {
    const owned = ownedResult?.data;
    if (!owned || owned.exercise_id !== exerciseId) {
      return { error: "התרגיל לא נמצא באימון שלך" };
    }
    // A session is logged in its own week only (mayLogSession()); the page
    // shows other weeks read only, and this is the check behind it.
    const sessionDate = (owned.session as { session_date: string } | null)?.session_date;
    if (!sessionDate || !mayLogSession(sessionDate, israelToday())) return { error: WEEK_CLOSED_MESSAGE };
  }

  const updateExisting = async (): Promise<LogResult> => {
    const { data: existing } = await typedFrom(supabase, "exercise_logs")
      .select("id, equipment_id, note_he")
      .eq("session_exercise_id", sessionExerciseId)
      .eq("trainee_id", user.id)
      .maybeSingle();

    if (!existing) return { error: "שגיאה בשמירת הרישום" };

    // Corrections from the list arrive without equipment/note context —
    // overwriting with null would erase the original scan attribution.
    const { data: updated, error } = await typedFrom(supabase, "exercise_logs")
      .update({
        sets,
        reps,
        weight_kg: weightKg,
        duration_seconds: durationSeconds,
        distance_m: distanceM,
        note_he: note ?? existing.note_he,
        equipment_id: equipmentId ?? existing.equipment_id,
        logged_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select()
      .single();

    if (error || !updated) {
      console.error("Update exercise log error:", error);
      return { error: "שגיאה בעדכון הרישום" };
    }

    revalidatePath("/dashboard/workout");
    return { success: true, data: updated as ExerciseLog };
  };

  if (sessionExerciseId) {
    const { data: existing } = await typedFrom(supabase, "exercise_logs")
      .select("id")
      .eq("session_exercise_id", sessionExerciseId)
      .eq("trainee_id", user.id)
      .maybeSingle();

    if (existing) return updateExisting();
  }

  const { data: created, error } = await typedFrom(supabase, "exercise_logs")
    .insert({
      trainee_id: user.id,
      exercise_id: exerciseId,
      session_exercise_id: sessionExerciseId,
      equipment_id: equipmentId,
      sets,
      reps,
      weight_kg: weightKg,
      duration_seconds: durationSeconds,
      distance_m: distanceM,
      note_he: note,
    })
    .select()
    .single();

  if (error || !created) {
    // Lost a double-tap race on the partial unique index: another insert for
    // the same session exercise landed first. Treat as a correction.
    if (sessionExerciseId && (error as { code?: string } | null)?.code === "23505") {
      return updateExisting();
    }
    console.error("Create exercise log error:", error);
    return { error: "שגיאה בשמירת הרישום" };
  }

  revalidatePath("/dashboard/workout");
  return { success: true, data: created as ExerciseLog };
}

/**
 * Marks the caller's own session complete.
 *
 * The ownership check runs on the user-scoped client (RLS returns only own
 * sessions); the write then goes through the admin client because trainees
 * deliberately have no UPDATE policy on training_sessions — RLS cannot
 * restrict columns, and a general trainee write could alter built_by or the
 * exercise targets. This action is the narrow completion path instead.
 */
export async function completeMySessionAction(
  sessionId: string,
): Promise<CompleteResult> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { error: "לא מחובר" };

  if (!isValidUUID(sessionId)) return { error: "מזהה אימון לא תקין" };

  const [{ data: session }, held] = await Promise.all([
    typedFrom(supabase, "training_sessions")
      .select(
        "id, trainee_id, session_date, completed_at, exercises:training_session_exercises(id, logs:exercise_logs(id))",
      )
      .eq("id", sessionId)
      .eq("trainee_id", user.id)
      .maybeSingle(),
    waitingForDoctor(user.id),
  ]);

  if (!session) return { error: "האימון לא נמצא" };
  if (session.completed_at) return { success: true };
  if (held) return { error: DOCTOR_HOLD_MESSAGE };
  if (!mayLogSession(session.session_date, israelToday())) return { error: WEEK_CLOSED_MESSAGE };

  // Completion means every exercise has a log — enforced here, not just by
  // the disabled button, or a direct call could show staff a completed
  // session with nothing done.
  const exercises = (session.exercises ?? []) as { id: string; logs: { id: string }[] }[];
  const unlogged = exercises.filter((exercise) => exercise.logs.length === 0);
  if (exercises.length === 0 || unlogged.length > 0) {
    return { error: `נשארו ${unlogged.length || exercises.length} תרגילים ללא רישום` };
  }

  const adminClient = createAdminClient();
  const { error } = await typedFrom(adminClient, "training_sessions")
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

/** Resolves a scanned code to active equipment. Any signed-in user. */
export async function resolveEquipmentCodeAction(code: string): Promise<
  | { success: true; data: { id: string; name_he: string } | null }
  | { error: string }
> {
  const subject = await getSubject();
  if (!subject) return { error: "לא מחובר" };
  const { db: supabase } = subject;

  const trimmed = code.trim();
  if (!trimmed || trimmed.length > 32) return { success: true, data: null };

  const { data, error } = await typedFrom(supabase, "equipment")
    .select("id, name_he")
    .eq("code", trimmed)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("Resolve equipment code error:", error);
    return { error: "שגיאה בזיהוי הציוד" };
  }

  return { success: true, data: data ?? null };
}

/** Exercises linked to one equipment, for the free-log path after a scan. */
/** What the trainee last recorded per exercise, keyed by exercise id. */
export type PreviousLogMap = Record<
  string,
  Pick<
    ExerciseLog,
    "sets" | "reps" | "weight_kg" | "duration_seconds" | "distance_m" | "logged_at"
  >
>;

/**
 * The caller's most recent log for each of the given exercises, excluding
 * today's session so "בפעם הקודמת" never echoes the row being edited.
 *
 * One query ordered newest-first, reduced client-side: the first row seen per
 * exercise is the latest. RLS already scopes this to the caller.
 */
export async function getPreviousLogsAction(
  exerciseIds: string[],
  excludeSessionExerciseIds: string[],
): Promise<{ success: true; data: PreviousLogMap } | { error: string }> {
  const subject = await getSubject();
  if (!subject) return { error: "לא מחובר" };
  const { db: supabase, userId } = subject;

  const ids = exerciseIds.filter(isValidUUID);
  if (ids.length === 0) return { success: true, data: {} };

  const { data, error } = await typedFrom(supabase, "exercise_logs")
    .select(
      "exercise_id, session_exercise_id, sets, reps, weight_kg, duration_seconds, distance_m, logged_at",
    )
    .eq("trainee_id", userId)
    .in("exercise_id", ids)
    .order("logged_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("Get previous logs error:", error);
    // A missing hint must never block logging.
    return { success: true, data: {} };
  }

  const excluded = new Set(excludeSessionExerciseIds);
  const latest: PreviousLogMap = {};

  for (const row of (data ?? []) as (PreviousLogMap[string] & {
    exercise_id: string;
    session_exercise_id: string | null;
  })[]) {
    if (row.session_exercise_id && excluded.has(row.session_exercise_id)) continue;
    if (latest[row.exercise_id]) continue;
    latest[row.exercise_id] = {
      sets: row.sets,
      reps: row.reps,
      weight_kg: row.weight_kg,
      duration_seconds: row.duration_seconds,
      distance_m: row.distance_m,
      logged_at: row.logged_at,
    };
  }

  return { success: true, data: latest };
}

/**
 * The scanned machine plus the exercises that run on it — the free-log path.
 *
 * Returns the profile too: the trainee's log form needs it to know which
 * fields to render, and equipment_authenticated_select already lets any
 * signed-in user read the catalog. Fetching it here rather than through the
 * admin/trainer-gated equipment action keeps it to one query and, unlike that
 * action, actually returns something for a trainee.
 */
export async function getEquipmentExercisesAction(equipmentId: string): Promise<
  | {
      success: true;
      data: { id: string; name_he: string | null; name_en: string | null }[];
      equipment: EquipmentProfile | null;
    }
  | { error: string }
> {
  const subject = await getSubject();
  if (!subject) return { error: "לא מחובר" };
  const { db: supabase } = subject;

  if (!isValidUUID(equipmentId)) return { error: "מזהה ציוד לא תקין" };

  const [exercises, machine] = await Promise.all([
    typedFrom(supabase, "workout_exercises")
      .select("id, name_he, name_en")
      .eq("equipment_id", equipmentId)
      .order("order_index", { ascending: true }),
    typedFrom(supabase, "equipment")
      .select(EQUIPMENT_PROFILE_COLUMNS)
      .eq("id", equipmentId)
      .maybeSingle(),
  ]);

  if (exercises.error) {
    console.error("Get equipment exercises error:", exercises.error);
    return { error: "שגיאה בטעינת התרגילים" };
  }

  return {
    success: true,
    data: exercises.data ?? [],
    // A missing profile is not fatal — the form falls back to sets/reps/weight.
    equipment: (machine.data as EquipmentProfile | null) ?? null,
  };
}
