import { describe, expect, it } from "vitest";
import { cleanCardInput, isIsoDay, isIsraelNow } from "../inputs";
import { levelCardView } from "../level-card";

describe("isIsoDay", () => {
  it("takes a real calendar day only", () => {
    expect(isIsoDay("2026-12-06")).toBe(true);
    expect(isIsoDay("2028-02-29")).toBe(true);
    expect(isIsoDay("2026-02-30")).toBe(false);
    expect(isIsoDay("2026-13-01")).toBe(false);
    expect(isIsoDay("2026-12-6")).toBe(false);
    expect(isIsoDay("2026-12-06T00:00:00Z")).toBe(false);
    expect(isIsoDay("")).toBe(false);
  });
});

describe("isIsraelNow", () => {
  it("needs a day and a minute of that day", () => {
    expect(isIsraelNow({ date: "2026-12-08", minutes: 0 })).toBe(true);
    expect(isIsraelNow({ date: "2026-12-08", minutes: 1439 })).toBe(true);
    expect(isIsraelNow({ date: "2026-12-08", minutes: 1440 })).toBe(false);
    expect(isIsraelNow({ date: "2026-12-08", minutes: -1 })).toBe(false);
    expect(isIsraelNow({ date: "2026-12-08", minutes: 60.5 })).toBe(false);
    expect(isIsraelNow({ date: "2026-12-08", minutes: Number.NaN })).toBe(false);
    expect(isIsraelNow({ date: "bad", minutes: 60 })).toBe(false);
  });
});

describe("cleanCardInput", () => {
  it("keeps good numbers as they are", () => {
    const input = { totalPoints: 1410, streakWeeks: 9, weekTrained: 1, weekTarget: 2 };
    expect(cleanCardInput(input)).toEqual(input);
  });

  it("turns broken counts into zero and a broken target into one", () => {
    expect(
      cleanCardInput({ totalPoints: Number.NaN, streakWeeks: -3, weekTrained: 2.7, weekTarget: 0 }),
    ).toEqual({ totalPoints: 0, streakWeeks: 0, weekTrained: 2, weekTarget: 1 });
    expect(
      cleanCardInput({ totalPoints: Infinity, streakWeeks: Number.NaN, weekTrained: -1, weekTarget: Number.NaN }),
    ).toEqual({ totalPoints: 0, streakWeeks: 0, weekTrained: 0, weekTarget: 1 });
  });

  it("is what the card is built from", () => {
    const view = levelCardView({ totalPoints: -50, streakWeeks: -1, weekTrained: -2, weekTarget: 0 });
    expect(view.standing.level).toBe(1);
    expect(view.multiplier).toBe(1);
    expect(view.weekTrained).toBe(0);
    expect(view.weekTarget).toBe(1);
    expect(view.weekPending).toBe(0);
  });
});
