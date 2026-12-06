/**
 * The training points of one finished week and what the ledger keeps of it.
 * Pure.
 *
 * Points are counted from POINTS_FROM_WEEK on: every Trainee starts there at
 * level 1 with a streak of 0. A week is written to the ledger once, after it
 * ended, keyed by its first day, so a later correction of the Roster never
 * moves points already given.
 */
import { MULTIPLIER_STEPS, multiplierFor, nextStreak, trainingPoints } from "./streak";
import type { WeekTally } from "./week-tally";

/** The first week that earns points (a Sunday). */
export const POINTS_FROM_WEEK = "2026-12-06";

export interface ScoredWeek extends WeekTally {
  multiplier: number;
  streakBefore: number;
  streakAfter: number;
  points: number;
}

export function scoreWeek(streakBefore: number, tally: WeekTally): ScoredWeek {
  const multiplier = multiplierFor(streakBefore);
  return {
    ...tally,
    multiplier,
    streakBefore,
    streakAfter: nextStreak(streakBefore, tally.outcome),
    points: trainingPoints(tally.trained, multiplier),
  };
}

/**
 * Whether the week needs a ledger row: it earned points or moved or held a
 * streak. A week with nothing (most former clients, every week) writes none,
 * and a Trainee with no row has a streak of 0.
 */
export function worthRecording(week: ScoredWeek): boolean {
  return week.points > 0 || week.streakBefore > 0 || week.streakAfter > 0;
}

/** The ledger source of a week's training points. */
export function weekSource(weekStart: string): string {
  return `week:${weekStart}`;
}

/** The next multiplier step above a streak, or null at the top. */
export function nextMultiplierStep(streakWeeks: number): { weeksLeft: number; multiplier: number } | null {
  const next = MULTIPLIER_STEPS.find((step) => step.fromWeeks > streakWeeks);
  return next ? { weeksLeft: next.fromWeeks - streakWeeks, multiplier: next.multiplier } : null;
}
