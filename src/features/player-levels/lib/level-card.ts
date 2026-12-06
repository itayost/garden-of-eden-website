/**
 * What the dashboard's level card shows. Pure.
 *
 * The total is what the ledger holds (finished weeks and, later, goals). The
 * week in progress is shown apart, as points still to be counted: the ledger
 * gets them once the week ends, at the multiplier the week started with.
 */
import { cleanCardInput } from "./inputs";
import { levelFor, type LevelStanding } from "./levels";
import { multiplierFor, trainingPoints } from "./streak";
import { nextMultiplierStep } from "./week-points";

export interface LevelCardInput {
  totalPoints: number;
  streakWeeks: number;
  weekTrained: number;
  weekTarget: number;
}

export interface LevelCardView {
  standing: LevelStanding;
  streakWeeks: number;
  multiplier: number;
  /** What one training is worth now. */
  perTraining: number;
  weekTrained: number;
  weekTarget: number;
  weekMet: boolean;
  /** Points this week will add when it ends. */
  weekPending: number;
  /** Full weeks still needed for the next multiplier, counting this one once it is met. */
  nextStep: { weeksLeft: number; multiplier: number; perTraining: number } | null;
}

export function levelCardView(raw: LevelCardInput): LevelCardView {
  const input = cleanCardInput(raw);
  const multiplier = multiplierFor(input.streakWeeks);
  const weekMet = input.weekTrained >= input.weekTarget;
  const next = nextMultiplierStep(input.streakWeeks);
  return {
    standing: levelFor(input.totalPoints),
    streakWeeks: input.streakWeeks,
    multiplier,
    perTraining: trainingPoints(1, multiplier),
    weekTrained: input.weekTrained,
    weekTarget: input.weekTarget,
    weekMet,
    weekPending: trainingPoints(input.weekTrained, multiplier),
    nextStep: next && {
      ...next,
      weeksLeft: Math.max(0, next.weeksLeft - (weekMet ? 1 : 0)),
      perTraining: trainingPoints(1, next.multiplier),
    },
  };
}

/** "x1.2" style, no trailing zeros. */
export function multiplierLabel(multiplier: number): string {
  return `x${Number(multiplier.toFixed(2))}`;
}
