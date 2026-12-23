/** A machine's row in the staff catalog, in words. */
import { MEASURE_DEFS } from "@/lib/validations/measures";
import type { Equipment } from "@/types/equipment";

type Measures = Pick<Equipment, "tracks_weight" | "tracks_reps" | "tracks_duration" | "tracks_distance">;

/** "משקל, חזרות". */
export const measuredText = (item: Measures): string =>
  MEASURE_DEFS.filter((measure) => item[measure.column])
    .map((measure) => measure.label)
    .join(", ");

/** "20 עד 120 ק"ג"; null when nobody wrote a range. */
export function weightRangeText({
  tracks_weight,
  weight_min_kg: min,
  weight_max_kg: max,
}: Pick<Equipment, "tracks_weight" | "weight_min_kg" | "weight_max_kg">): string | null {
  if (!tracks_weight || (min === null && max === null)) return null;
  if (min === null) return `עד ${max} ק"ג`;
  return max === null ? `מ-${min} ק"ג` : `${min} עד ${max} ק"ג`;
}

export const exercisesText = (count: number) => (count === 1 ? "תרגיל אחד" : `${count} תרגילים`);
