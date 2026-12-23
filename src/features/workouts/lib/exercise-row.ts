import {
  isEquipmentKind,
  isExerciseLevel,
  isMovementPattern,
} from "@/features/workouts/lib/exercise-options";
import type { WorkoutExercise } from "@/features/workouts/lib/types";
import { EQUIPMENT_PROFILE_COLUMNS, type EquipmentProfile } from "@/types/equipment";

/** A `workout_exercises` row as `EXERCISE_SELECT` reads it. */
export interface RawWorkoutExercise {
  id: string;
  main_category: string;
  movement_pattern: string | null;
  level: number | null;
  equipment_kinds: string[] | null;
  name_he: string | null;
  name_en: string | null;
  equipment_id: string | null;
  cues_he: string | null;
  goal_he: string | null;
  video_url: string | null;
  order_index: number;
  default_sets: number | null;
  default_reps: number | null;
  default_weight_kg: number | null;
  default_duration_seconds: number | null;
  default_distance_m: number | null;
  default_reps_he: string | null;
  default_load_he: string | null;
  default_tempo: string | null;
  default_rest_seconds: number | null;
  /** Embedded catalog row: the real link, plus the full profile. */
  equipment_ref?: (EquipmentProfile & { code: string }) | null;
}

/**
 * Columns the library reads.
 *
 * The `equipment_ref` embed does double duty: it names the linked machine, and
 * it carries the full profile so the session builder can seed a row's targets
 * without a second round trip per exercise added.
 */
export const EXERCISE_SELECT = `id, main_category, movement_pattern, level, equipment_kinds, name_he, name_en, equipment_id, cues_he, goal_he, video_url, order_index, default_sets, default_reps, default_weight_kg, default_duration_seconds, default_distance_m, default_reps_he, default_load_he, default_tempo, default_rest_seconds, equipment_ref:equipment(code, ${EQUIPMENT_PROFILE_COLUMNS})`;

export function mapExercise(raw: RawWorkoutExercise): WorkoutExercise {
  return {
    id: raw.id,
    mainCategory: raw.main_category,
    movementPattern: isMovementPattern(raw.movement_pattern) ? raw.movement_pattern : null,
    level: isExerciseLevel(raw.level) ? raw.level : null,
    equipmentKinds: (raw.equipment_kinds ?? []).filter(isEquipmentKind),
    nameHe: raw.name_he,
    nameEn: raw.name_en,
    equipmentId: raw.equipment_id,
    equipmentName: raw.equipment_ref?.name_he ?? null,
    equipmentCode: raw.equipment_ref?.code ?? null,
    equipmentProfile: raw.equipment_ref ?? null,
    defaultSets: raw.default_sets,
    defaultReps: raw.default_reps,
    defaultWeightKg: raw.default_weight_kg,
    defaultDurationSeconds: raw.default_duration_seconds,
    defaultDistanceM: raw.default_distance_m,
    defaultRepsHe: raw.default_reps_he,
    defaultLoadHe: raw.default_load_he,
    defaultTempo: raw.default_tempo,
    defaultRestSeconds: raw.default_rest_seconds,
    cuesHe: raw.cues_he,
    goalHe: raw.goal_he,
    videoUrl: raw.video_url,
    orderIndex: raw.order_index,
  };
}
