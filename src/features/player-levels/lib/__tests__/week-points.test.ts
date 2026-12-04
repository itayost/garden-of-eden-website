import { describe, expect, it } from "vitest";
import { levelCardView, multiplierLabel } from "../level-card";
import { nextMultiplierStep, scoreWeek, weekSource, worthRecording } from "../week-points";

describe("scoreWeek", () => {
  it("earns at the multiplier the week started with", () => {
    expect(scoreWeek(4, { trained: 2, target: 2, outcome: "met" })).toMatchObject({
      multiplier: 1.2,
      points: 24,
      streakAfter: 5,
    });
    expect(scoreWeek(9, { trained: 1, target: 2, outcome: "missed" })).toMatchObject({
      multiplier: 1.5,
      points: 15,
      streakAfter: 4,
    });
  });
});

describe("worthRecording", () => {
  it("skips a week with no points and no streak", () => {
    expect(worthRecording(scoreWeek(0, { trained: 0, target: 1, outcome: "missed" }))).toBe(false);
    expect(worthRecording(scoreWeek(2, { trained: 0, target: 1, outcome: "missed" }))).toBe(true);
    expect(worthRecording(scoreWeek(3, { trained: 0, target: 1, outcome: "excused" }))).toBe(true);
  });
});

describe("weekSource", () => {
  it("keys a week by its first day", () => {
    expect(weekSource("2026-12-06")).toBe("week:2026-12-06");
  });
});

describe("nextMultiplierStep", () => {
  it("names the weeks left to the next step", () => {
    expect(nextMultiplierStep(0)).toEqual({ weeksLeft: 4, multiplier: 1.2 });
    expect(nextMultiplierStep(9)).toEqual({ weeksLeft: 3, multiplier: 2 });
    expect(nextMultiplierStep(12)).toBeNull();
  });
});

describe("levelCardView", () => {
  it("shows the week in progress apart from the total", () => {
    const view = levelCardView({ totalPoints: 1410, streakWeeks: 9, weekTrained: 1, weekTarget: 2 });
    expect(view.standing.level).toBe(8);
    expect(view).toMatchObject({ multiplier: 1.5, weekPending: 15, weekMet: false });
    expect(view.nextStep).toEqual({ weeksLeft: 3, multiplier: 2, perTraining: 20 });
  });

  it("counts a met week toward the next step", () => {
    const view = levelCardView({ totalPoints: 0, streakWeeks: 3, weekTrained: 1, weekTarget: 1 });
    expect(view.nextStep).toEqual({ weeksLeft: 0, multiplier: 1.2, perTraining: 12 });
  });
});

describe("multiplierLabel", () => {
  it("drops trailing zeros", () => {
    expect(multiplierLabel(1)).toBe("x1");
    expect(multiplierLabel(1.2)).toBe("x1.2");
    expect(multiplierLabel(2)).toBe("x2");
  });
});
