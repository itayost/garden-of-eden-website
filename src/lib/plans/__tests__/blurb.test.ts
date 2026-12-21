import { describe, it, expect } from "vitest";
import { hasSessionPrice, namesValidity, shekelAmounts, shownBlurb } from "../blurb";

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
  it("drops a typed validity even with no price, since the product's own field is shown", () => {
    expect(shownBlurb("תוקף: 6 חודשים")).toBeNull();
    expect(shownBlurb("מנצלים בקצב שלכם. תוקף: 6 חודשים")).toBe("מנצלים בקצב שלכם");
    expect(shownBlurb("מנצלים בקצב שלכם. בתוקף חצי שנה")).toBe("מנצלים בקצב שלכם");
  });
  it("leaves a blurb with no per-session price or validity as typed", () => {
    expect(shownBlurb("מנוי חודשי")).toBe("מנוי חודשי");
    expect(shownBlurb("2 אימונים בשבוע, . הבחירה המשתלמת ביותר")).toBe("2 אימונים בשבוע, . הבחירה המשתלמת ביותר");
  });
  it("treats an empty blurb as none", () => {
    expect(shownBlurb(null)).toBeNull();
    expect(shownBlurb("  ")).toBeNull();
  });
});

describe("namesValidity", () => {
  it("finds a typed validity sentence", () => {
    expect(namesValidity("תוקף: 14 שבועות")).toBe(true);
    expect(namesValidity("מנצלים בקצב שלכם. בתוקף חצי שנה")).toBe(true);
  });
  it("finds one in brackets or after a colon", () => {
    expect(namesValidity("מנצלים בקצב שלכם (בתוקף 14 שבועות)")).toBe(true);
    expect(namesValidity("תוקף: חצי שנה")).toBe(true);
    expect(shownBlurb("מנצלים בקצב שלכם (בתוקף 14 שבועות)")).toBe("מנצלים בקצב שלכם");
  });
  it("leaves the word alone when it names no length", () => {
    expect(namesValidity("ההנחה לאחים בתוקף כל השנה")).toBe(false);
  });
  it("leaves other words alone", () => {
    expect(namesValidity("מנוי חודשי")).toBe(false);
    expect(namesValidity("2 אימונים בשבוע, . הבחירה המשתלמת ביותר")).toBe(false);
  });
});

describe("shekelAmounts", () => {
  it("reads every amount in shekels, in any of the ways it is written", () => {
    expect(shekelAmounts("המנוי עולה 350 ₪, והכרטיסייה ₪1,200.")).toEqual([350, 1200]);
    expect(shekelAmounts('99.5 ש"ח או 150 שקלים')).toEqual([99.5, 150]);
  });

  it("finds nothing in numbers that are not amounts", () => {
    expect(shekelAmounts("2 אימונים בשבוע, 20 אימונים בכרטיסייה")).toEqual([]);
  });
});
