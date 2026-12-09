import { describe, it, expect } from "vitest";
import {
  MONTH_DAYS,
  forValidity,
  readValidity,
  validFor,
  validityDays,
  validityLabel,
  validityParts,
  validityProblem,
} from "../validity";

describe("validityLabel", () => {
  it("names whole months first, a month being 30 days", () => {
    expect(MONTH_DAYS).toBe(30);
    expect(validityLabel(30)).toBe("חודש");
    expect(validityLabel(60)).toBe("חודשיים");
    expect(validityLabel(120)).toBe("4 חודשים");
    expect(validityLabel(180)).toBe("חצי שנה");
    expect(validityLabel(210)).toBe("7 חודשים");
    expect(validityLabel(360)).toBe("12 חודשים");
  });

  it("names whole weeks when the days are not whole months", () => {
    expect(validityLabel(7)).toBe("שבוע");
    expect(validityLabel(14)).toBe("שבועיים");
    expect(validityLabel(98)).toBe("14 שבועות");
    expect(validityLabel(196)).toBe("28 שבועות");
  });

  it("names days otherwise, and a year as a year", () => {
    expect(validityLabel(1)).toBe("יום אחד");
    expect(validityLabel(2)).toBe("יומיים");
    expect(validityLabel(45)).toBe("45 ימים");
    expect(validityLabel(365)).toBe("שנה");
  });
});

describe("validityParts and validityDays", () => {
  it("opens the editor in the unit the label uses", () => {
    expect(validityParts(180)).toEqual({ amount: 6, unit: "months" });
    expect(validityParts(98)).toEqual({ amount: 14, unit: "weeks" });
    expect(validityParts(45)).toEqual({ amount: 45, unit: "days" });
  });

  it("turns what the admin chose back into days", () => {
    expect(validityDays({ amount: 6, unit: "months" })).toBe(180);
    expect(validityDays({ amount: 3, unit: "months" })).toBe(90);
    expect(validityDays({ amount: 14, unit: "weeks" })).toBe(98);
    expect(validityDays({ amount: 100, unit: "days" })).toBe(100);
  });

  it("round-trips every stored length", () => {
    for (const days of [1, 7, 30, 45, 98, 120, 180, 196, 365, 730]) {
      expect(validityDays(validityParts(days))).toBe(days);
    }
  });
});

describe("validityProblem", () => {
  it("accepts a whole positive length up to two years", () => {
    expect(validityProblem({ amount: 4, unit: "months" })).toBeNull();
    expect(validityProblem({ amount: 730, unit: "days" })).toBeNull();
  });

  it("refuses an empty, partial, zero or too long length", () => {
    expect(validityProblem({ amount: Number.NaN, unit: "months" })).not.toBeNull();
    expect(validityProblem({ amount: 1.5, unit: "months" })).not.toBeNull();
    expect(validityProblem({ amount: 0, unit: "weeks" })).not.toBeNull();
    expect(validityProblem({ amount: 25, unit: "months" })).not.toBeNull();
  });
});

describe("the phrases built on validityLabel", () => {
  it("says how long a plan is valid, and for how long a time plan runs", () => {
    expect(validFor(180)).toBe("בתוקף חצי שנה");
    expect(forValidity(30)).toBe("לחודש");
    expect(forValidity(180)).toBe("לחצי שנה");
    expect(forValidity(120)).toBe("ל-4 חודשים");
  });
});

describe("readValidity", () => {
  it("reads what the admin typed into days, or the problem", () => {
    expect(readValidity("6", "months")).toEqual({ days: 180, problem: null });
    expect(readValidity(" ", "weeks").days).toBeNull();
    expect(readValidity("0", "days").problem).not.toBeNull();
  });
});
