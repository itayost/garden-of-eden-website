import type { PreviousLogMap } from "@/lib/actions/trainee-workout";
import { formatMeasures, resolveDefaults } from "@/lib/utils/performance-profile";
import type { SessionExercise } from "@/types/training-session";
import type { LogDialogTarget, LogDialogValues } from "./LogExerciseDialog";

/** How the player's workout page names an exercise, tells what was done on it, and opens its log form. */

export function exerciseName(exercise: SessionExercise): string {
  return exercise.exercise?.name_he ?? exercise.exercise?.name_en ?? "תרגיל";
}

export const isLogged = (exercise: SessionExercise) => (exercise.logs?.length ?? 0) > 0;

export function loggedLine(exercise: SessionExercise): string | null {
  const log = exercise.logs?.[0];
  if (!log) return null;
  if (log.as_planned) return "בוצע לפי היעד";
  const measures = formatMeasures(log);
  return measures ? `בוצע · ${measures}` : "בוצע";
}

/**
 * Where a fresh log form starts.
 *
 * Precedence: the trainer's target, then what the trainee did last time on
 * this exercise, then the exercise/equipment defaults. Each measure resolves
 * independently: a target of "3 sets" still inherits last time's weight.
 */
function buildPrefill(exercise: SessionExercise, previous: PreviousLogMap[string] | undefined): LogDialogValues {
  const defaults = resolveDefaults(exercise.exercise ?? null, exercise.exercise?.equipment_ref ?? null);

  return {
    sets: exercise.target_sets ?? previous?.sets ?? defaults.sets,
    reps: exercise.target_reps ?? previous?.reps ?? defaults.reps,
    weightKg: exercise.target_weight_kg ?? previous?.weight_kg ?? defaults.weightKg,
    durationSeconds: exercise.target_duration_seconds ?? previous?.duration_seconds ?? defaults.durationSeconds,
    distanceM: exercise.target_distance_m ?? previous?.distance_m ?? defaults.distanceM,
  };
}

/** The dialog target for a session exercise, with its machine profile. */
export function toDialogTarget(
  exercise: SessionExercise,
  equipmentId: string | null,
  previousLogs: PreviousLogMap,
): LogDialogTarget {
  const log = exercise.logs?.[0];
  const previous = previousLogs[exercise.exercise_id];
  const prefill = buildPrefill(exercise, previous);
  // One tap logged only what the target says in numbers; the rest starts
  // where a fresh form would.
  const rest = log?.as_planned ? prefill : null;

  return {
    exerciseId: exercise.exercise_id,
    exerciseName: exerciseName(exercise),
    sessionExerciseId: exercise.id,
    equipmentId: equipmentId ?? exercise.exercise?.equipment_id ?? null,
    equipment: exercise.exercise?.equipment_ref ?? null,
    existing: log
      ? {
          sets: log.sets ?? rest?.sets ?? null,
          reps: log.reps ?? rest?.reps ?? null,
          weightKg: log.weight_kg ?? rest?.weightKg ?? null,
          durationSeconds: log.duration_seconds ?? rest?.durationSeconds ?? null,
          distanceM: log.distance_m ?? rest?.distanceM ?? null,
        }
      : undefined,
    prefill,
    previous: previous ?? null,
  };
}
