import { describe, expect, it } from "vitest";
import { levelCardView } from "../level-card";
import { nextStepLine, pendingLine, streakLine, toNextLine, weekLine } from "../copy";

const view = (over: Partial<Parameters<typeof levelCardView>[0]> = {}) =>
  levelCardView({ totalPoints: 1410, streakWeeks: 9, weekTrained: 1, weekTarget: 2, ...over });

describe("level card lines", () => {
  it("names the way to the next level", () => {
    expect(toNextLine(view())).toBe("עוד 90 נקודות לרמה 9");
  });

  it("names the streak", () => {
    expect(streakLine(view({ streakWeeks: 0 }))).toBe("עוד לא התחלת רצף");
    expect(streakLine(view({ streakWeeks: 1 }))).toBe("שבוע אחד ברצף");
    expect(streakLine(view())).toBe("9 שבועות ברצף");
  });

  it("names the week's target only when it is more than one", () => {
    expect(weekLine(view())).toBe("אימונים השבוע: 1 מתוך 2 (יעד השבוע 2)");
    expect(weekLine(view({ weekTarget: 1, weekTrained: 0 }))).toBe("אימונים השבוע: 0 מתוך 1");
  });

  it("names the next multiplier", () => {
    expect(nextStepLine(view())).toBe("עוד 3 שבועות מלאים למכפיל x2");
    expect(nextStepLine(view({ streakWeeks: 3, weekTrained: 2 }))).toBe("השבוע הזה מעלה אותך למכפיל x1.2");
    expect(nextStepLine(view({ streakWeeks: 12 }))).toBe("הגעת למכפיל הכי גבוה");
  });

  it("shows the week's points only when there are some", () => {
    expect(pendingLine(view())).toBe("15 נקודות מהשבוע הזה ייכנסו ביום ראשון");
    expect(pendingLine(view({ weekTrained: 0 }))).toBeNull();
  });
});
