import type { SessionExercise } from "@/types/training-session";
import { countsRounds, restText, sameInterval, type BlockGroup } from "./blocks";

/**
 * The target of one exercise as the player's chips: "8 חזרות", "14 ק״ג",
 * "טמפו 3-1-1". What the block's own sentence already says (the rounds, the
 * rest after the last exercise, one work time for all) is not said again.
 * Pure.
 */

type TargetRow = Pick<
  SessionExercise,
  | "target_sets"
  | "target_reps_he"
  | "target_load_he"
  | "target_reps"
  | "target_weight_kg"
  | "target_duration_seconds"
  | "target_distance_m"
  | "tempo"
  | "rest_seconds"
>;

const repsChip = (reps: string) => (reps === "1" ? "חזרה אחת" : /^\d+(-\d+)?$/.test(reps) ? `${reps} חזרות` : reps);

export function targetChips(group: BlockGroup<TargetRow>, index: number): string[] {
  const { type } = group.block;
  const { row } = group.rows[index];
  const oneInterval = type === "interval" && sameInterval(group.rows.map((r) => r.row));
  const reps = row.target_reps_he ?? (row.target_reps === null ? null : String(row.target_reps));
  // After the last exercise of a round the sentence says how long to rest.
  const restSaid = oneInterval || ((type === "superset" || type === "circuit") && index === group.rows.length - 1);

  const chips: (string | null | false)[] = [
    !countsRounds(type) && row.target_sets !== null && (row.target_sets === 1 ? "סט אחד" : `${row.target_sets} סטים`),
    !(oneInterval && row.target_reps_he) && reps && repsChip(reps.trim()),
    row.target_load_he || (row.target_weight_kg !== null && `${row.target_weight_kg} ק"ג`),
    !(oneInterval && !row.target_reps_he) && row.target_duration_seconds !== null && restText(row.target_duration_seconds, true),
    row.target_distance_m !== null && `${row.target_distance_m} מ׳`,
    row.tempo && `טמפו ${row.tempo}`,
    !restSaid && Boolean(row.rest_seconds) && `מנוחה ${restText(row.rest_seconds ?? 0, true)}`,
  ];
  return chips.filter((chip): chip is string => Boolean(chip));
}
