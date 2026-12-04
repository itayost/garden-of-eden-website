/**
 * Levels and tiers from a Trainee's total points. Pure.
 *
 * Going from level n to n+1 costs FIRST_STEP + STEP_GROWTH * (n - 1) points:
 * 100 to reach level 2, then 25 more for every level after it. Points never go
 * down, so the level never goes down either.
 */

export const FIRST_STEP = 100;
export const STEP_GROWTH = 25;

export type TierKey = "beginner" | "consistent" | "pro" | "elite" | "legend";

export interface Tier {
  key: TierKey;
  labelHe: string;
  /** The first level of the tier. */
  fromLevel: number;
}

/** Tiers in ascending order. The last one has no upper level. */
export const TIERS: readonly Tier[] = [
  { key: "beginner", labelHe: "מתחיל", fromLevel: 1 },
  { key: "consistent", labelHe: "מתמיד", fromLevel: 5 },
  { key: "pro", labelHe: "מקצוען", fromLevel: 10 },
  { key: "elite", labelHe: "עילית", fromLevel: 15 },
  { key: "legend", labelHe: "אגדה", fromLevel: 20 },
];

/** Points needed to go from `level` to `level + 1`. */
export function stepCost(level: number): number {
  return FIRST_STEP + STEP_GROWTH * (level - 1);
}

/** Total points at which `level` starts (level 1 starts at 0). */
export function levelFloor(level: number): number {
  const n = level - 1;
  return FIRST_STEP * n + (STEP_GROWTH * n * (n - 1)) / 2;
}

export function tierFor(level: number): Tier {
  return TIERS.reduce((found, tier) => (level >= tier.fromLevel ? tier : found), TIERS[0]);
}

export interface LevelStanding {
  level: number;
  tier: Tier;
  total: number;
  /** Total points where this level started. */
  floor: number;
  /** Total points where the next level starts. */
  nextAt: number;
  /** Points still missing for the next level. */
  toNext: number;
  /** Share of this level already done, 0 to 1. */
  progress: number;
}

/** Where a total of points stands. Negative or fractional totals are floored at 0. */
export function levelFor(totalPoints: number): LevelStanding {
  const total = Math.max(0, Math.floor(Number.isFinite(totalPoints) ? totalPoints : 0));
  let level = 1;
  while (levelFloor(level + 1) <= total) level += 1;
  const floor = levelFloor(level);
  const nextAt = levelFloor(level + 1);
  return {
    level,
    tier: tierFor(level),
    total,
    floor,
    nextAt,
    toNext: nextAt - total,
    progress: (total - floor) / (nextAt - floor),
  };
}
