import { describe, expect, it } from "vitest";
import { checkGoal, checkGoals, goalDifficulty, goalProgress, type CheckedGoal } from "../goal-points";

describe("goalDifficulty", () => {
  const jumps = { median: 180, benchmark: 200 };
  const sprints = { median: 2.1, benchmark: 2.0 };

  it("rates a target by where it lands in the age group", () => {
    expect(goalDifficulty(175, false, jumps)).toBe("easy");
    expect(goalDifficulty(180, false, jumps)).toBe("medium");
    expect(goalDifficulty(200, false, jumps)).toBe("hard");
  });

  it("reads timed tests the other way", () => {
    expect(goalDifficulty(2.2, true, sprints)).toBe("easy");
    expect(goalDifficulty(2.05, true, sprints)).toBe("medium");
    expect(goalDifficulty(1.98, true, sprints)).toBe("hard");
  });

  it("counts a goal with no group as easy", () => {
    expect(goalDifficulty(250, false, null)).toBe("easy");
  });
});

describe("goalProgress", () => {
  it("measures the share of the way, both directions", () => {
    expect(goalProgress({ baseline: 8, target: 11, result: 9.8 })).toBeCloseTo(0.6);
    expect(goalProgress({ baseline: 2.12, target: 2.05, result: 2.08 })).toBeCloseTo(4 / 7);
    expect(goalProgress({ baseline: 8, target: 11, result: 7 })).toBe(0);
    expect(goalProgress({ baseline: 5, target: 5, result: 5.5 })).toBe(0);
  });
});

const goal = (over: Partial<CheckedGoal>): CheckedGoal => ({
  goalId: "g",
  baseline: 178,
  target: 190,
  result: 192,
  lowerIsBetter: false,
  difficulty: "medium",
  ...over,
});

describe("checkGoal", () => {
  it("pays the goal's worth when reached", () => {
    expect(checkGoal(goal({}))).toMatchObject({ outcome: "achieved", points: 150 });
    expect(checkGoal(goal({ baseline: 2.12, target: 2.05, result: 2.03, lowerIsBetter: true, difficulty: "hard" })))
      .toMatchObject({ outcome: "achieved", points: 200 });
  });

  it("pays a third from half way", () => {
    expect(checkGoal(goal({ result: 184 }))).toMatchObject({ outcome: "progressed", points: 50 });
    expect(checkGoal(goal({ result: 183 }))).toMatchObject({ outcome: "not_yet", points: 0 });
  });

  it("pays nothing for a test that was not run", () => {
    expect(checkGoal(goal({ result: null }))).toMatchObject({ outcome: "not_tested", points: 0 });
  });
});

describe("checkGoals", () => {
  it("adds the all-goals bonus only when every goal was reached", () => {
    const all = checkGoals([goal({ goalId: "a" }), goal({ goalId: "b", difficulty: "easy" })], false);
    expect(all).toMatchObject({ allGoalsBonus: 50, total: 300 });

    const some = checkGoals([goal({ goalId: "a" }), goal({ goalId: "b", result: null })], true);
    expect(some).toMatchObject({ allGoalsBonus: 0, personalBestBonus: 20, total: 170 });
  });

  it("gives nothing for an Assessment with no goals but a personal best", () => {
    expect(checkGoals([], true)).toMatchObject({ allGoalsBonus: 0, total: 20 });
  });
});
