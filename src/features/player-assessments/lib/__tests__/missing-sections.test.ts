import { describe, expect, it } from "vitest";
import type { SectionCompleteness } from "@/types/assessment";
import { byWhatIsLeft, isSectionDone, missingText } from "../missing-sections";

const section = (key: SectionCompleteness["key"], completed: number, total: number): SectionCompleteness => ({
  key,
  title: key,
  completed,
  total,
});

describe("isSectionDone", () => {
  it("needs every test of a measured section and one mental note", () => {
    expect(isSectionDone(section("dribbling", 4, 5))).toBe(false);
    expect(isSectionDone(section("dribbling", 5, 5))).toBe(true);
    expect(isSectionDone(section("mental", 0, 5))).toBe(false);
    expect(isSectionDone(section("mental", 1, 5))).toBe(true);
  });
});

describe("missingText", () => {
  it("names an untouched section, and counts a started one", () => {
    expect(missingText([section("sprints", 3, 3), section("power", 0, 3), section("mental", 0, 5)])).toBe(
      "כוח בעיטה, מנטלי",
    );
    expect(missingText([section("dribbling", 3, 5)])).toBe("כדרור 3 מתוך 5");
  });

  it("is empty when nothing is missing", () => {
    expect(missingText([section("sprints", 3, 3)])).toBe("");
  });
});

describe("byWhatIsLeft", () => {
  it("puts started ones first and done ones last, keeping the order inside each", () => {
    const rows = ["a", "b", "c", "d"].map((id) => ({ id }));
    const sorted = byWhatIsLeft(rows, { a: "full", b: "none", c: "partial", d: "none" });
    expect(sorted.map((r) => r.id)).toEqual(["c", "b", "d", "a"]);
    expect(rows.map((r) => r.id)).toEqual(["a", "b", "c", "d"]);
  });
});
