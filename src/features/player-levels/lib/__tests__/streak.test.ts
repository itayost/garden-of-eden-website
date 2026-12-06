import { describe, expect, it } from "vitest";
import { multiplierFor, nextStreak, trainingPoints, walkStreak } from "../streak";
import { weekOutcome, weeklyTarget } from "../weekly-target";

describe("multiplierFor", () => {
  it("steps up at 4, 8 and 12 weeks", () => {
    expect(multiplierFor(0)).toBe(1);
    expect(multiplierFor(3)).toBe(1);
    expect(multiplierFor(4)).toBe(1.2);
    expect(multiplierFor(8)).toBe(1.5);
    expect(multiplierFor(12)).toBe(2);
    expect(multiplierFor(30)).toBe(2);
  });
});

describe("nextStreak", () => {
  it("grows by one on a met week and holds on an excused one", () => {
    expect(nextStreak(5, "met")).toBe(6);
    expect(nextStreak(5, "excused")).toBe(5);
  });

  it("drops one multiplier step on a missed week, not to zero", () => {
    expect(nextStreak(9, "missed")).toBe(4);
    expect(nextStreak(15, "missed")).toBe(8);
    expect(nextStreak(5, "missed")).toBe(0);
    expect(nextStreak(2, "missed")).toBe(0);
  });
});

describe("walkStreak", () => {
  it("earns each week at the multiplier the week started with", () => {
    const weeks = ["met", "met", "met", "met", "met", "missed", "met"].map((outcome, i) => ({
      weekStart: `2026-10-${String(i + 1).padStart(2, "0")}`,
      outcome: outcome as "met" | "missed",
    }));
    const walked = walkStreak(weeks);
    expect(walked.map((w) => w.multiplier)).toEqual([1, 1, 1, 1, 1.2, 1.2, 1]);
    expect(walked.map((w) => w.streakAfter)).toEqual([1, 2, 3, 4, 5, 0, 1]);
  });
});

describe("trainingPoints", () => {
  it("multiplies 10 a training and rounds", () => {
    expect(trainingPoints(2, 1.5)).toBe(30);
    expect(trainingPoints(1, 1.2)).toBe(12);
    expect(trainingPoints(-1, 2)).toBe(0);
  });
});

describe("weeklyTarget", () => {
  it("asks a capped plan for its weekly cap and anyone else for one training", () => {
    expect(weeklyTarget("subscription")).toBe(2);
    expect(weeklyTarget("term")).toBe(2);
    expect(weeklyTarget("session_card")).toBe(1);
    expect(weeklyTarget(null)).toBe(1);
  });
});

describe("weekOutcome", () => {
  it("meets the target, else is excused or missed", () => {
    expect(weekOutcome({ trained: 2, target: 2, excused: false })).toBe("met");
    expect(weekOutcome({ trained: 2, target: 2, excused: true })).toBe("met");
    expect(weekOutcome({ trained: 1, target: 2, excused: true })).toBe("excused");
    expect(weekOutcome({ trained: 1, target: 2, excused: false })).toBe("missed");
  });
});
