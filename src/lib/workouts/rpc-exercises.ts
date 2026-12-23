import type { z } from "zod";
import type { sessionExerciseSchema } from "@/lib/validations/training-session";

/** A checked exercise row; a session's also says which stored row it edits. */
type CheckedExercise = z.output<typeof sessionExerciseSchema> & { id?: string | null };

/**
 * Exercise rows as the database functions take them
 * (replace_session_exercises, replace_template_exercises and the two that
 * save a whole program), in the order they were sent.
 */
export const toRpcExercises = (exercises: readonly CheckedExercise[]) =>
  exercises.map((exercise, index) => ({
    id: exercise.id ?? null,
    exercise_id: exercise.exerciseId,
    order_index: index,
    target_sets: exercise.targetSets,
    target_reps_he: exercise.targetReps,
    target_load_he: exercise.targetLoad,
    target_reps: exercise.targetRepsNum,
    target_weight_kg: exercise.targetWeightKg,
    target_duration_seconds: exercise.targetDurationSeconds,
    target_distance_m: exercise.targetDistanceM,
    notes_he: exercise.notes,
    block_index: exercise.blockIndex,
    tempo: exercise.tempo,
    rest_seconds: exercise.restSeconds,
  }));
