import { MEASURE_BOUNDS } from "@/lib/validations/measures";

/**
 * "בוצע" in one tap (online programs, stage 2): what is logged when the
 * trainee did the exercise as the coach wrote it. The numbers of the target,
 * read out of its words where the coach typed words ("8 לצד", "14 ק״ג",
 * "15 שנ׳"); what cannot be read as one number ("8-10", "עד כשל") is left
 * empty, never guessed. Pure.
 */

export interface PlannedTarget {
  target_sets: number | null;
  target_reps_he: string | null;
  target_load_he: string | null;
  target_reps: number | null;
  target_weight_kg: number | null;
  target_duration_seconds: number | null;
  target_distance_m: number | null;
}

export interface PlannedMeasures {
  sets: number | null;
  reps: number | null;
  weight_kg: number | null;
  duration_seconds: number | null;
  distance_m: number | null;
}

/** Whether the coach wrote anything to do "by". With no target the numbers are asked for, as before. */
export function hasTarget(target: PlannedTarget): boolean {
  return (
    target.target_sets !== null ||
    Boolean(target.target_reps_he) ||
    Boolean(target.target_load_he) ||
    target.target_reps !== null ||
    target.target_weight_kg !== null ||
    target.target_duration_seconds !== null ||
    target.target_distance_m !== null
  );
}

const REPS = /^(\d+)(?:\s*(?:חזרות|(?:חזרות\s*)?(?:לכל\s+|כל\s+|ל)(?:צד|רגל|יד|כיוון)).*)?$/;
const SECONDS = /^(\d+)\s*(?:שנ|שניות)/;
const MINUTES = /^(\d+)\s*(?:דק|דקות)/;
const METERS = /^(\d+)\s*(?:מ['׳]|מטר)/;
const KILOS = /^(\d+(?:\.\d+)?)\s*(?:ק["״]?ג|kg)/i;

function numberIn(text: string | null, pattern: RegExp, bounds: { min: number; max: number }, times = 1): number | null {
  const match = text?.trim().match(pattern);
  if (!match) return null;
  const value = Number(match[1]) * times;
  return value >= bounds.min && value <= bounds.max ? value : null;
}

export function plannedMeasures(target: PlannedTarget): PlannedMeasures {
  const words = target.target_reps_he;
  return {
    sets: target.target_sets,
    reps: words ? numberIn(words, REPS, MEASURE_BOUNDS.reps) : target.target_reps,
    weight_kg: target.target_weight_kg ?? numberIn(target.target_load_he, KILOS, MEASURE_BOUNDS.weightKg),
    duration_seconds:
      target.target_duration_seconds ??
      numberIn(words, SECONDS, MEASURE_BOUNDS.durationSeconds) ??
      numberIn(words, MINUTES, MEASURE_BOUNDS.durationSeconds, 60),
    distance_m: target.target_distance_m ?? numberIn(words, METERS, MEASURE_BOUNDS.distanceM),
  };
}

/** What the exercise's studio machine records, as far as one tap is concerned. */
interface MachineMeasures {
  tracks_weight: boolean;
  tracks_duration: boolean;
  tracks_distance: boolean;
  tracks_reps: boolean;
}

/**
 * What one tap on "בוצע" logs, or null when the trainee has to say the
 * numbers: the coach wrote no target, or the machine records something the
 * target does not name, such as the weight, which next time's hint needs.
 */
export function oneTapMeasures(target: PlannedTarget, machine: MachineMeasures | null): PlannedMeasures | null {
  if (!hasTarget(target)) return null;
  const planned = plannedMeasures(target);
  if (!machine) return planned;
  const { tracks_weight: weight, tracks_reps: reps, tracks_duration: time, tracks_distance: distance } = machine;
  if (weight && planned.weight_kg === null) return null;
  if (reps && planned.reps === null) return null;
  // A treadmill has both; either one says what was done.
  if ((time || distance) && !(time && planned.duration_seconds !== null) && !(distance && planned.distance_m !== null)) return null;
  return planned;
}
