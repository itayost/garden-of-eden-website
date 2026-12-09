import { describe, expect, it } from "vitest";

import { agoText, lastTrainedLabel } from "../labels";

const TODAY = "2026-12-09";

describe("lastTrainedLabel", () => {
  it("says nothing for a row with no trainee", () => {
    expect(lastTrainedLabel(null, {}, TODAY)).toBeNull();
  });

  it("names the day and how long ago, marked from two weeks", () => {
    expect(lastTrainedLabel("a", { a: "2026-12-04" }, TODAY)).toEqual({ date: "4.12", ago: "לפני 5 ימים", away: false });
    expect(lastTrainedLabel("a", { a: "2026-11-25" }, TODAY)?.away).toBe(true);
  });

  it("says more than the window for a trainee with no training in it", () => {
    expect(lastTrainedLabel("a", {}, TODAY)).toEqual({ date: null, ago: "מעל 60 יום", away: true });
  });
});

describe("agoText", () => {
  it("reads today and yesterday as words", () => {
    expect([agoText(0), agoText(1), agoText(2)]).toEqual(["היום", "אתמול", "לפני 2 ימים"]);
  });
});
