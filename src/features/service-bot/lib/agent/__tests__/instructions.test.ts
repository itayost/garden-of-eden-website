import { describe, expect, it } from "vitest";
import { BUSINESS_DETAILS } from "../../../../../../content/cancellation-policy";
import { BOT_INSTRUCTIONS } from "../instructions";

describe("BOT_INSTRUCTIONS", () => {
  it("carries both branches' knowledge from the site's content", () => {
    expect(BOT_INSTRUCTIONS).toContain("רחוב המלך שלמה 57, חיפה");
    expect(BOT_INSTRUCTIONS).toContain(BUSINESS_DETAILS.address);
    expect(BOT_INSTRUCTIONS).toContain("תקנון סניף חיפה");
    expect(BOT_INSTRUCTIONS).toContain("תקנון סניף קריית אתא");
  });

  it("has nothing left unfilled", () => {
    expect(BOT_INSTRUCTIONS).not.toMatch(/undefined|\[object Object\]/);
  });
});
