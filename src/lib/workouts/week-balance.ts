import type { MovementPattern } from "@/features/workouts/lib/exercise-options";
import { countsMinutes, countsRounds } from "./blocks";
import type { BuilderBlock } from "./builder-blocks";

/**
 * How a week's strength work splits: pushing against pulling, knee against
 * hip, in sets. Pure.
 */

export const BALANCE_SIDES = {
  push: { label: "דחיקה", patterns: ["hpush", "vpush"] },
  pull: { label: "משיכה", patterns: ["hpull", "vpull"] },
  knee: { label: "ברך", patterns: ["squat", "lunge"] },
  hip: { label: "ירך", patterns: ["hinge"] },
} as const satisfies Record<string, { label: string; patterns: readonly MovementPattern[] }>;
export type BalanceSide = keyof typeof BALANCE_SIDES;

export type WeekBalance = Record<BalanceSide, number>;

/** A side is short when the one facing it has at least twice its sets, and at least this many more. */
const GAP_SETS = 4;

const PAIRS = [
  ["push", "pull"],
  ["knee", "hip"],
] as const satisfies readonly (readonly [BalanceSide, BalanceSide])[];

/** Sets of an exercise; in a block of rounds, one a round. On the clock nobody knows ahead, so it counts none. */
const setsOf = (block: BuilderBlock, targetSets: number | null) => {
  if (countsMinutes(block.type)) return 0;
  return (countsRounds(block.type) ? Number(block.rounds) : targetSets) || 0;
};

export function weekBalance(blocks: readonly BuilderBlock[]): WeekBalance {
  const sets = blocks.flatMap((block) =>
    block.rows.map((row) => ({ pattern: row.pattern, sets: setsOf(block, row.targetSets) })),
  );
  const of = (side: BalanceSide) => {
    const patterns: readonly string[] = BALANCE_SIDES[side].patterns;
    return sets.filter((row) => row.pattern !== null && patterns.includes(row.pattern)).reduce((sum, row) => sum + row.sets, 0);
  };
  return { push: of("push"), pull: of("pull"), knee: of("knee"), hip: of("hip") };
}

/** The sides that need more, at most one of each pair. */
export function balanceGaps(balance: WeekBalance): BalanceSide[] {
  const short = (low: BalanceSide, high: BalanceSide) =>
    balance[high] >= balance[low] * 2 && balance[high] - balance[low] >= GAP_SETS;
  return PAIRS.flatMap(([a, b]) => (short(a, b) ? [a] : short(b, a) ? [b] : []));
}
