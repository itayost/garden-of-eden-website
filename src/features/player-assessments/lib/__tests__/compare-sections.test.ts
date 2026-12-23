import { describe, expect, it } from "vitest";
import { ASSESSMENT_SECTIONS, type PlayerAssessment } from "@/types/assessment";
import { COMPARE_SECTIONS, measuredValue, shownValue, writtenNotes } from "../compare-sections";

const assessment = {
  id: "a",
  sprint_5m: 1.12,
  jump_right_leg: null,
  coordination: "advanced",
  concentration_notes: "  מרוכז  ",
  notes: "   ",
} as PlayerAssessment;

describe("COMPARE_SECTIONS", () => {
  it("holds every measured and judged field of the form, once", () => {
    const rows = COMPARE_SECTIONS.flatMap((section) => section.rows.map((row) => row.field as string));
    const fields = ASSESSMENT_SECTIONS.filter((s) => s.type !== "textarea").flatMap((s) => s.fields);
    expect([...rows].sort()).toEqual([...fields].sort());
  });
});

describe("shownValue and measuredValue", () => {
  it("shows a number as it is and a judgement in Hebrew", () => {
    expect(shownValue(assessment, "sprint_5m")).toBe("1.12");
    expect(shownValue(assessment, "coordination")).toBe("מתקדמת");
    expect(shownValue(assessment, "jump_right_leg")).toBeNull();
    expect(shownValue(assessment, "jump_left_leg")).toBeNull();
  });

  it("measures only numbers", () => {
    expect(measuredValue(assessment, "sprint_5m")).toBe(1.12);
    expect(measuredValue(assessment, "coordination")).toBeNull();
  });
});

describe("writtenNotes", () => {
  it("keeps only fields with words", () => {
    expect(writtenNotes(assessment)).toEqual([{ label: "ריכוז", text: "מרוכז" }]);
  });
});
