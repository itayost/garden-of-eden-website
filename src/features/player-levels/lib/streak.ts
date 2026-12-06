/**
 * The weekly attendance streak and its multiplier. Pure.
 *
 * A week counts toward the streak when the Trainee met the week's target
 * (`weeklyTarget()`). A missed week drops the streak one multiplier step, not
 * to zero. An excused week (a medical Freeze, or a week the academy held no
 * training) leaves the streak as it was. Training points earned in a week are
 * multiplied by the multiplier of the streak the week started with.
 */

export type WeekOutcome = "met" | "missed" | "excused";

export interface MultiplierStep {
  /** Weeks in a row needed for this step. */
  fromWeeks: number;
  multiplier: number;
}

/** Ascending. The first step starts at 0 weeks. */
export const MULTIPLIER_STEPS: readonly MultiplierStep[] = [
  { fromWeeks: 0, multiplier: 1 },
  { fromWeeks: 4, multiplier: 1.2 },
  { fromWeeks: 8, multiplier: 1.5 },
  { fromWeeks: 12, multiplier: 2 },
];

function stepIndex(weeks: number): number {
  let index = 0;
  MULTIPLIER_STEPS.forEach((step, i) => {
    if (weeks >= step.fromWeeks) index = i;
  });
  return index;
}

export function multiplierFor(weeks: number): number {
  return MULTIPLIER_STEPS[stepIndex(weeks)].multiplier;
}

/** The streak after one more week. */
export function nextStreak(weeks: number, outcome: WeekOutcome): number {
  if (outcome === "met") return weeks + 1;
  if (outcome === "excused") return weeks;
  const index = stepIndex(weeks);
  return index === 0 ? 0 : MULTIPLIER_STEPS[index - 1].fromWeeks;
}

export interface StreakWeek {
  /** The week's first day, ISO date. */
  weekStart: string;
  outcome: WeekOutcome;
  /** The multiplier this week's training points were earned at. */
  multiplier: number;
  /** The streak after this week. */
  streakAfter: number;
}

/** Walks finished weeks, oldest first, from a streak of 0. */
export function walkStreak(
  weeks: readonly { weekStart: string; outcome: WeekOutcome }[],
): StreakWeek[] {
  return weeks.reduce<StreakWeek[]>((walked, week) => {
    const before = walked.at(-1)?.streakAfter ?? 0;
    return [
      ...walked,
      {
        weekStart: week.weekStart,
        outcome: week.outcome,
        multiplier: multiplierFor(before),
        streakAfter: nextStreak(before, week.outcome),
      },
    ];
  }, []);
}

/** What one training is worth before the multiplier. */
export const POINTS_PER_TRAINING = 10;

/** Points for `trainings` trainings at a multiplier, rounded to whole points. */
export function trainingPoints(trainings: number, multiplier: number): number {
  return Math.round(Math.max(0, trainings) * POINTS_PER_TRAINING * multiplier);
}
