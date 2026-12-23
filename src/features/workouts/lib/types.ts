import type { EquipmentKind, ExerciseLevel, MovementPattern } from "./exercise-options";
import type { EquipmentProfile } from "@/types/equipment";

/** Exercises on one page of the library, and of the picker. */
export const EXERCISES_PAGE_SIZE = 25;

export interface WorkoutExercise {
  id: string;
  mainCategory: string;
  /** Null until staff say how the exercise moves; same for the level. */
  movementPattern: MovementPattern | null;
  level: ExerciseLevel | null;
  /** What it needs, in kinds; the studio's own machine is `equipmentId`. */
  equipmentKinds: EquipmentKind[];
  nameHe: string | null;
  nameEn: string | null;
  /** Structured link to the equipment catalog; drives QR scan matching. */
  equipmentId: string | null;
  /** Denormalized for the library table, so a linked row reads as linked. */
  equipmentName: string | null;
  equipmentCode: string | null;
  /** The machine's profile, so the session builder seeds without a fetch. */
  equipmentProfile: EquipmentProfile | null;
  /** Per-exercise default overrides. NULL means inherit from the equipment. */
  defaultSets: number | null;
  defaultReps: number | null;
  defaultWeightKg: number | null;
  defaultDurationSeconds: number | null;
  defaultDistanceM: number | null;
  /** In words, for an exercise on no machine: "8-10", "RPE 7". */
  defaultRepsHe: string | null;
  defaultLoadHe: string | null;
  defaultTempo: string | null;
  defaultRestSeconds: number | null;
  cuesHe: string | null;
  goalHe: string | null;
  /** A YouTube or Vimeo link, or null. */
  videoUrl: string | null;
  orderIndex: number;
}

/**
 * Sentinel for "exercises linked to no machine". Not a UUID, so it can never
 * collide with a real equipment id. Lives here rather than beside the query:
 * `actions/exercises.ts` is a "use server" module and may only export async
 * functions.
 */
export const UNLINKED_EQUIPMENT_FILTER = "__unlinked__";

export interface ExerciseFilters {
  mainCategory?: string;
  pattern?: string;
  /** An equipment kind the exercise needs. */
  kind?: string;
  /** Only exercises that need nothing beyond these kinds; one with no kind set always passes. */
  within?: readonly string[];
  level?: number;
  search?: string;
  /** An equipment id, or UNLINKED_EQUIPMENT_FILTER for rows with no machine. */
  equipmentId?: string;
  /** Only exercises with no video yet. */
  withoutVideo?: boolean;
}

export interface ExercisePage {
  rows: WorkoutExercise[];
  /** Exercises the filters leave, before "without a video" narrows them. */
  total: number;
  /** How many of those have no video. */
  withoutVideo: number;
}

export interface WorkoutProgram {
  id: string;
  name: string;
  description: string | null;
  weeks: number;
  periodizationType: string | null;
  createdBy: string | null;
  orderIndex: number;
}

export interface ProgramCell {
  week: number;
  sets: number | null;
  repsHe: string;
  loadHe: string;
  notesHe: string;
}

export interface ProgramExerciseRow {
  key: string;            // stable client key (db id for existing rows, generated for new)
  exerciseId: string;
  exerciseName: string;   // display only (from the joined exercise)
  notesHe: string;
  cells: ProgramCell[];   // length === program.weeks, indexed by week-1
}

export interface ProgramGrid {
  program: WorkoutProgram;
  rows: ProgramExerciseRow[];
}
