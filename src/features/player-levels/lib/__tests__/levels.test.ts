import { describe, expect, it } from "vitest";
import { levelFloor, levelFor, stepCost, tierFor } from "../levels";

describe("stepCost", () => {
  it("costs 100 for level 2 and 25 more for each level after", () => {
    expect(stepCost(1)).toBe(100);
    expect(stepCost(2)).toBe(125);
    expect(stepCost(7)).toBe(250);
  });
});

describe("levelFloor", () => {
  it("adds up the steps below a level", () => {
    expect(levelFloor(1)).toBe(0);
    expect(levelFloor(2)).toBe(100);
    expect(levelFloor(3)).toBe(225);
    expect(levelFloor(8)).toBe(1225);
    expect(levelFloor(10)).toBe(1800);
  });
});

describe("levelFor", () => {
  it("starts everyone at level 1", () => {
    expect(levelFor(0)).toMatchObject({ level: 1, floor: 0, nextAt: 100, toNext: 100, progress: 0 });
  });

  it("moves up exactly at a level's floor", () => {
    expect(levelFor(99).level).toBe(1);
    expect(levelFor(100).level).toBe(2);
    expect(levelFor(1225).level).toBe(8);
  });

  it("reports the way to the next level", () => {
    const standing = levelFor(1410);
    expect(standing).toMatchObject({ level: 8, floor: 1225, nextAt: 1500, toNext: 90 });
    expect(standing.progress).toBeCloseTo(185 / 275);
    expect(standing.tier.labelHe).toBe("מתמיד");
  });

  it("treats a negative, fractional or broken total as whole points from 0", () => {
    expect(levelFor(-50).total).toBe(0);
    expect(levelFor(150.9).total).toBe(150);
    expect(levelFor(Number.NaN).total).toBe(0);
  });
});

describe("tierFor", () => {
  it("names the tier a level is in", () => {
    expect(tierFor(4).key).toBe("beginner");
    expect(tierFor(5).key).toBe("consistent");
    expect(tierFor(14).key).toBe("pro");
    expect(tierFor(15).key).toBe("elite");
    expect(tierFor(40).key).toBe("legend");
  });
});
