import { describe, expect, it } from "vitest";
import { levelCardView } from "../level-card";
import { howItWorks, multiplierSpoken, nextStepLine, pendingLine, streakLine, toNextLine, weekLine } from "../copy";

const view = (over: Partial<Parameters<typeof levelCardView>[0]> = {}) =>
  levelCardView({ totalPoints: 1410, streakWeeks: 9, weekTrained: 1, weekTarget: 2, ...over });

describe("level card lines", () => {
  it("names the way to the next level", () => {
    expect(toNextLine(view())).toBe("עוד 90 נקודות לרמה 9");
  });

  it("names the streak, and opens a new player with what a training is worth", () => {
    expect(streakLine(view({ totalPoints: 0, streakWeeks: 0 }))).toBe("האימון הראשון שווה 10 נקודות");
    expect(streakLine(view({ streakWeeks: 0 }))).toBe("הרצף מתחיל בשבוע מלא");
    expect(streakLine(view({ streakWeeks: 0, weekTarget: 1 }))).toBe("הרצף מתחיל באימון הבא");
    expect(streakLine(view({ streakWeeks: 1 }))).toBe("שבוע מלא אחד ברצף");
    expect(streakLine(view())).toBe("9 שבועות מלאים ברצף");
  });

  it("names the week once", () => {
    expect(weekLine(view())).toBe("אימונים השבוע: 1 מתוך 2");
  });

  it("speaks the multiplier as points per training", () => {
    expect(multiplierSpoken(view())).toBe("מכפיל x1.5: כל אימון שווה 15 נקודות");
  });

  it("names the next multiplier by what a training will be worth", () => {
    expect(nextStepLine(view())).toEqual({ text: "עוד 3 שבועות מלאים, וכל אימון יהיה שווה 20 נקודות", top: false });
    expect(nextStepLine(view({ streakWeeks: 6, weekTrained: 2 })).text).toBe(
      "עוד שבוע מלא אחד, וכל אימון יהיה שווה 15 נקודות",
    );
    expect(nextStepLine(view({ streakWeeks: 3, weekTrained: 2 })).text).toBe("מהשבוע הבא כל אימון יהיה שווה 12 נקודות");
    expect(nextStepLine(view({ streakWeeks: 12 }))).toEqual({ text: "מכפיל השיא: כל אימון שווה 20 נקודות", top: true });
  });

  it("shows the week's points only when there are some", () => {
    expect(pendingLine(view())).toBe("15 נקודות מהשבוע הזה ייכנסו ביום ראשון");
    expect(pendingLine(view({ weekTrained: 0 }))).toBeNull();
  });

  it("explains the week by its own target", () => {
    expect(howItWorks(2)[1]).toBe("שבוע מלא: 2 אימונים בשבוע (ראשון עד שבת).");
    expect(howItWorks(1)[1]).toBe("שבוע מלא: לפחות אימון אחד בשבוע (ראשון עד שבת).");
  });
});
