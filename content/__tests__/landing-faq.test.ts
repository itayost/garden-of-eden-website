import { describe, it, expect } from "vitest";
import { FAQ_ITEMS, faqFor } from "../landing-faq";
import { KIRYAT_ATA_LANDING } from "../landing-kiryat-ata";

describe("faqFor", () => {
  it("returns every question with no branch copy", () => {
    expect(faqFor()).toEqual(FAQ_ITEMS);
  });

  it("has unique ids", () => {
    const ids = FAQ_ITEMS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("replaces an overridden answer and keeps the question", () => {
    const [first] = faqFor({ overrides: { "faq-1": "תשובה אחרת" } });
    expect(first.question).toBe(FAQ_ITEMS[0].question);
    expect(first.answer).toBe("תשובה אחרת");
  });

  it("leaves out omitted ids and keeps the order", () => {
    const items = faqFor({ omit: ["faq-2"] });
    expect(items.map((item) => item.id)).not.toContain("faq-2");
    expect(items.map((item) => item.id)).toEqual(
      FAQ_ITEMS.filter((item) => item.id !== "faq-2").map((item) => item.id),
    );
  });

  it("does not change the shared list", () => {
    const before = FAQ_ITEMS[0].answer;
    faqFor({ overrides: { "faq-1": "x" } });
    expect(FAQ_ITEMS[0].answer).toBe(before);
  });

  it("names only real ids in the קריית אתא copy", () => {
    const ids = new Set(FAQ_ITEMS.map((item) => item.id));
    for (const id of [...Object.keys(KIRYAT_ATA_LANDING.faqOverrides), ...KIRYAT_ATA_LANDING.faqOmit]) {
      expect(ids.has(id)).toBe(true);
    }
  });
});
