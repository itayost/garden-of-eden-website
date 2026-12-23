"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { isValidUUID } from "@/lib/validations/common";
import {
  exerciseSchema,
  type ExerciseInput,
  type ExerciseParsed,
} from "@/lib/validations/workout-exercise";
import { normalizeCategoryName } from "@/features/workouts/lib/grid-utils";

const REVALIDATE_PATH = "/admin/workouts/exercises";

type ActionResult<T = unknown> =
  | ({ success: true } & T)
  | { error: string; fieldErrors?: Record<string, string[]> };

/** What the form sets; the original library's free-text columns are not among it. */
const exerciseColumns = (data: ExerciseParsed) => ({
  ...data,
  main_category: normalizeCategoryName(data.main_category),
  equipment_id: data.equipment_id ?? null,
});

// ---------------------------------------------------------------------------
// createExercise
// ---------------------------------------------------------------------------

export async function createExercise(input: ExerciseInput): Promise<ActionResult<{ exerciseId: string }>> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  const validated = exerciseSchema.safeParse(input);
  if (!validated.success) {
    return {
      error: "אימות נתונים נכשל",
      fieldErrors: validated.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const adminClient = createAdminClient();

  try {
    const { data: maxOrder } = (await typedFrom(adminClient, "workout_exercises")
      .select("order_index")
      .order("order_index", { ascending: false })
      .limit(1)
      .maybeSingle()) as { data: { order_index: number } | null };

    const orderIndex = (maxOrder?.order_index ?? 0) + 1;

    const { data: created, error: insertError } = (await typedFrom(
      adminClient,
      "workout_exercises"
    )
      .insert({
        ...exerciseColumns(validated.data),
        order_index: orderIndex,
      })
      .select("id")
      .single()) as { data: { id: string } | null; error: unknown };

    if (insertError || !created) {
      console.error("createExercise insert error:", insertError);
      return { error: "שגיאה ביצירת תרגיל" };
    }

    revalidatePath(REVALIDATE_PATH);
    return { success: true, exerciseId: created.id };
  } catch (err) {
    console.error("createExercise error:", err);
    return { error: "שגיאה ביצירת תרגיל" };
  }
}

// ---------------------------------------------------------------------------
// updateExercise
// ---------------------------------------------------------------------------

export async function updateExercise(
  id: string,
  input: ExerciseInput
): Promise<ActionResult<{ exerciseId: string }>> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!isValidUUID(id)) return { error: "מזהה תרגיל לא תקין" };

  const validated = exerciseSchema.safeParse(input);
  if (!validated.success) {
    return {
      error: "אימות נתונים נכשל",
      fieldErrors: validated.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const adminClient = createAdminClient();

  try {
    const { error: updateError } = await typedFrom(adminClient, "workout_exercises")
      .update(exerciseColumns(validated.data))
      .eq("id", id);

    if (updateError) {
      console.error("updateExercise error:", updateError);
      return { error: "שגיאה בעדכון תרגיל" };
    }

    revalidatePath(REVALIDATE_PATH);
    return { success: true, exerciseId: id };
  } catch (err) {
    console.error("updateExercise error:", err);
    return { error: "שגיאה בעדכון תרגיל" };
  }
}

// ---------------------------------------------------------------------------
// bulkLinkEquipment
// ---------------------------------------------------------------------------

/** Above this, a single update is doing something nobody meant to do. */
const BULK_LINK_LIMIT = 200;

/**
 * One machine hosts many exercises, and linking them one dialog at a time is
 * how every exercise stayed unlinked. A null equipmentId unlinks instead.
 */
export async function bulkLinkEquipment(
  exerciseIds: string[],
  equipmentId: string | null,
): Promise<ActionResult & { updated?: number }> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  const ids = [...new Set(exerciseIds)].filter(isValidUUID);
  if (ids.length === 0) return { error: "לא נבחרו תרגילים" };
  if (ids.length > BULK_LINK_LIMIT) {
    return { error: `אפשר לקשר עד ${BULK_LINK_LIMIT} תרגילים בבת אחת` };
  }
  if (equipmentId !== null && !isValidUUID(equipmentId)) {
    return { error: "מזהה ציוד לא תקין" };
  }

  const adminClient = createAdminClient();

  try {
    // Selecting back the affected rows: ids the caller sent may no longer exist
    // (a stale page, or another admin deleting meanwhile), and the toast should
    // report what actually changed rather than what was asked for.
    const { data, error: updateError } = (await typedFrom(adminClient, "workout_exercises")
      .update({ equipment_id: equipmentId })
      .in("id", ids)
      .select("id")) as { data: { id: string }[] | null; error: unknown };

    if (updateError) {
      console.error("bulkLinkEquipment error:", updateError);
      return { error: "שגיאה בקישור התרגילים" };
    }

    revalidatePath(REVALIDATE_PATH);
    return { success: true, updated: data?.length ?? 0 };
  } catch (err) {
    console.error("bulkLinkEquipment error:", err);
    return { error: "שגיאה בקישור התרגילים" };
  }
}

// ---------------------------------------------------------------------------
// deleteExercise
// ---------------------------------------------------------------------------

/**
 * Every table whose `exercise_id` is `ON DELETE CASCADE` against
 * `workout_exercises`. Each one loses rows silently when an exercise goes, so
 * each one has to be counted before the delete — a program the exercise sits in
 * and a trainee's logged performance are as destructive to lose as a template.
 */
const EXERCISE_REFERENCE_TABLES = [
  { table: "session_template_exercises", label: "תבניות" },
  { table: "training_session_exercises", label: "אימונים" },
  { table: "slot_workout_exercises", label: "אימונים קבוצתיים" },
  { table: "workout_program_exercises", label: "תוכניות" },
  { table: "exercise_logs", label: "דיווחי ביצוע" },
] as const;

/** The references that would be destroyed, empty when the exercise is unused. */
async function countExerciseReferences(
  adminClient: ReturnType<typeof createAdminClient>,
  id: string,
): Promise<{ label: string; count: number }[] | null> {
  const results = await Promise.all(
    EXERCISE_REFERENCE_TABLES.map(async ({ table, label }) => {
      const { count, error } = (await typedFrom(adminClient, table)
        .select("id", { count: "exact", head: true })
        .eq("exercise_id", id)) as { count: number | null; error: unknown };
      return { label, count: count ?? 0, error };
    }),
  );

  const failed = results.find((result) => result.error);
  if (failed) {
    console.error("countExerciseReferences error:", failed.error);
    return null;
  }

  return results
    .filter((result) => result.count > 0)
    .map(({ label, count }) => ({ label, count }));
}

export async function deleteExercise(id: string): Promise<ActionResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!isValidUUID(id)) return { error: "מזהה תרגיל לא תקין" };

  const adminClient = createAdminClient();

  try {
    // Deleting a referenced exercise cascades rows away in templates, programs,
    // and the sessions and logs trainees already filled, so refuse and say where
    // it is used.
    const references = await countExerciseReferences(adminClient, id);
    if (!references) return { error: "שגיאה בבדיקת השימוש בתרגיל" };

    if (references.length > 0) {
      const used = references.map(({ count, label }) => `${count} ${label}`).join(" וב-");
      return { error: `לא ניתן למחוק: התרגיל בשימוש ב-${used}. אפשר לערוך אותו במקום.` };
    }

    const { error: deleteError } = await typedFrom(adminClient, "workout_exercises")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("deleteExercise error:", deleteError);
      return { error: "שגיאה במחיקת תרגיל" };
    }

    revalidatePath(REVALIDATE_PATH);
    return { success: true };
  } catch (err) {
    console.error("deleteExercise error:", err);
    return { error: "שגיאה במחיקת תרגיל" };
  }
}
