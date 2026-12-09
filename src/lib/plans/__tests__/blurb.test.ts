import { describe, it, expect } from "vitest";
import { hasSessionPrice, shownBlurb } from "../blurb";

describe("hasSessionPrice", () => {
  it("finds a price per session in any of the ways staff type it", () => {
    expect(hasSessionPrice("125 ₪ לאימון")).toBe(true);
    expect(hasSessionPrice("₪210 לאימון")).toBe(true);
    expect(hasSessionPrice("(90 ₪ למפגש)")).toBe(true);
    expect(hasSessionPrice('100 ש"ח לאימון')).toBe(true);
    expect(hasSessionPrice("150 שקל לאימון")).toBe(true);
    expect(hasSessionPrice("100 ש״ח לאימון")).toBe(true);
    expect(hasSessionPrice("100 שח לאימון")).toBe(true);
    expect(hasSessionPrice("125 ₪ לכל אימון")).toBe(true);
    expect(hasSessionPrice("לאימון: 150 ₪")).toBe(true);
  });
  it("leaves session counts and plain words alone", () => {
    expect(hasSessionPrice("3 מפגשים. חד-פעמי לשחקן חדש")).toBe(false);
    expect(hasSessionPrice("2 אימונים בשבוע")).toBe(false);
    expect(hasSessionPrice("מנצלים בקצב שלכם")).toBe(false);
  });
  it("leaves a plan price beside a plural or an unrelated session word alone", () => {
    expect(hasSessionPrice("4 מפגשים ב-360 ₪, הרשמה למפגשים באפליקציה")).toBe(false);
    expect(hasSessionPrice("360 ₪ לחבילה, נרשמים לאימון באפליקציה")).toBe(false);
  });
});

describe("shownBlurb", () => {
  it("drops a per-session price and keeps the rest", () => {
    expect(shownBlurb("מנצלים בקצב שלכם. ₪210 לאימון")).toBe("מנצלים בקצב שלכם");
  });
  it("drops a per-session price in parentheses", () => {
    expect(shownBlurb("4 מפגשים (90 ₪ למפגש). חד-פעמי לשחקן חדש")).toBe("4 מפגשים. חד-פעמי לשחקן חדש");
  });
  it("drops the validity sentence the card already shows under the price", () => {
    expect(shownBlurb("125 ₪ לאימון. תוקף: 14 שבועות")).toBeNull();
    expect(shownBlurb('100 ש"ח לאימון. תוקף: 28 שבועות')).toBeNull();
  });
  it("leaves a blurb with no per-session price as typed", () => {
    expect(shownBlurb("מנוי חודשי")).toBe("מנוי חודשי");
    expect(shownBlurb("2 אימונים בשבוע, . הבחירה המשתלמת ביותר")).toBe("2 אימונים בשבוע, . הבחירה המשתלמת ביותר");
  });
  it("treats an empty blurb as none", () => {
    expect(shownBlurb(null)).toBeNull();
    expect(shownBlurb("  ")).toBeNull();
  });
});
