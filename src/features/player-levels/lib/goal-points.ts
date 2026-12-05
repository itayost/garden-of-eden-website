/**
 * Points a goal check at an Assessment gives. Pure.
 *
 * Goal points are a bonus on top of attendance. A goal's worth comes from how
 * far its target reaches into the Trainee's age group: a target still worse
 * than the group median is easy, one between the median and the group's bar
 * (its upper quartile) is medium, and one at or beyond the bar is hard. With no
 * group to compare (too few values, or no birthdate), a goal counts as easy.
 */

export type GoalDifficulty = "easy" | "medium" | "hard";

export const GOAL_WORTH: Record<GoalDifficulty, number> = { easy: 100, medium: 150, hard: 200 };
export const ALL_GOALS_BONUS = 50;
export const PERSONAL_BEST_BONUS = 20;
/** Share of the distance to the target that earns the partial points. */
export const PARTIAL_FROM = 0.5;

export interface GroupBar {
  median: number;
  benchmark: number;
}

/** Whether `a` is at least as good as `b`. */
function atLeast(a: number, b: number, lowerIsBetter: boolean): boolean {
  return lowerIsBetter ? a <= b : a >= b;
}

export function goalDifficulty(
  target: number,
  lowerIsBetter: boolean,
  group: GroupBar | null,
): GoalDifficulty {
  if (!group) return "easy";
  if (atLeast(target, group.benchmark, lowerIsBetter)) return "hard";
  if (atLeast(target, group.median, lowerIsBetter)) return "medium";
  return "easy";
}

/**
 * Share of the way from baseline to target, 0 when it got worse. A target at
 * the baseline has no way to measure: 0, and checkGoal() calls a result that
 * reaches it achieved.
 */
export function goalProgress(input: {
  baseline: number;
  target: number;
  result: number;
}): number {
  const distance = input.target - input.baseline;
  if (distance === 0) return 0;
  return Math.max(0, (input.result - input.baseline) / distance);
}

export interface CheckedGoal {
  goalId: string;
  baseline: number;
  target: number;
  /** The Assessment's value, null when the test was not run. */
  result: number | null;
  lowerIsBetter: boolean;
  difficulty: GoalDifficulty;
}

export type GoalOutcome = "achieved" | "progressed" | "not_yet" | "not_tested";

export interface GoalCheckLine {
  goalId: string;
  outcome: GoalOutcome;
  progress: number;
  points: number;
}

export interface GoalCheck {
  lines: GoalCheckLine[];
  allGoalsBonus: number;
  personalBestBonus: number;
  total: number;
}

export function checkGoal(goal: CheckedGoal): GoalCheckLine {
  if (goal.result === null) {
    return { goalId: goal.goalId, outcome: "not_tested", progress: 0, points: 0 };
  }
  const worth = GOAL_WORTH[goal.difficulty];
  const progress = goalProgress({ baseline: goal.baseline, target: goal.target, result: goal.result });
  if (atLeast(goal.result, goal.target, goal.lowerIsBetter)) {
    return { goalId: goal.goalId, outcome: "achieved", progress: Math.max(1, progress), points: worth };
  }
  if (progress >= PARTIAL_FROM) {
    return { goalId: goal.goalId, outcome: "progressed", progress, points: Math.round(worth / 3) };
  }
  return { goalId: goal.goalId, outcome: "not_yet", progress, points: 0 };
}

/**
 * The whole check of one Assessment. The all-goals bonus needs every checked
 * goal achieved (a goal whose test was not run blocks it); a personal best in
 * any test of the Assessment adds its bonus once.
 */
export function checkGoals(goals: readonly CheckedGoal[], hasPersonalBest: boolean): GoalCheck {
  const lines = goals.map(checkGoal);
  const allAchieved = lines.length > 0 && lines.every((line) => line.outcome === "achieved");
  const allGoalsBonus = allAchieved ? ALL_GOALS_BONUS : 0;
  const personalBestBonus = hasPersonalBest ? PERSONAL_BEST_BONUS : 0;
  const total = lines.reduce((sum, line) => sum + line.points, 0) + allGoalsBonus + personalBestBonus;
  return { lines, allGoalsBonus, personalBestBonus, total };
}
