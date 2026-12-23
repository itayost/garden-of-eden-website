import { describe, expect, it } from "vitest";
import type { PlayerAssessment } from "@/types/assessment";
import { filledCount, FORM_SECTIONS, formChanges, lastValues, parseField, toFormValues, typedNumber } from "../form-values";

const EMPTY = toFormValues(null);
const section = (key: string) => FORM_SECTIONS.find((s) => s.key === key)!;

describe("toFormValues", () => {
  it("shows stored values as text and the rest empty", () => {
    const values = toFormValues({ sprint_5m: 1.12, coordination: "basic", notes: null } as PlayerAssessment);
    expect(values.sprint_5m).toBe("1.12");
    expect(values.coordination).toBe("basic");
    expect(values.notes).toBe("");
  });
});

describe("lastValues", () => {
  it("takes each field from the newest assessment that has it", () => {
    const last = lastValues([
      { sprint_5m: 1.09, sprint_20m: null },
      { sprint_5m: 1.12, sprint_20m: 3.31 },
    ] as PlayerAssessment[]);
    expect(last.sprint_5m).toBe("1.09");
    expect(last.sprint_20m).toBe("3.31");
    expect(last.notes).toBe("");
    expect(lastValues([])).toEqual(EMPTY);
  });
});

describe("filledCount", () => {
  it("counts what was entered, the general notes among the mental ones", () => {
    expect(filledCount({ ...EMPTY, sprint_5m: "1.1", sprint_10m: " " }, section("sprints"))).toBe(1);
    expect(section("mental").fields).toHaveLength(6);
    expect(filledCount({ ...EMPTY, notes: "טוב" }, section("mental"))).toBe(1);
  });
});

describe("parseField", () => {
  it("reads numbers, with a comma too, and an empty field as nothing", () => {
    expect(parseField("sprint_5m", " 1,12 ")).toEqual({ value: 1.12 });
    expect(parseField("sprint_5m", "")).toEqual({ value: null });
  });

  it("refuses what is not a number or outside the range the database takes", () => {
    expect(parseField("sprint_5m", "1.2.3")).toEqual({ problem: "צריך להיות מספר" });
    expect(parseField("shuffle_10m", "31")).toEqual({ problem: "מספר מחוץ לטווח" });
    expect(parseField("sprint_5m", "0")).toEqual({ problem: "מספר מחוץ לטווח" });
  });

  it("keeps text and a judgement as they are", () => {
    expect(parseField("notes", " טוב ")).toEqual({ value: "טוב" });
    expect(parseField("coordination", "basic")).toEqual({ value: "basic" });
    expect(parseField("notes", "א".repeat(1001))).toEqual({ problem: "הטקסט ארוך מדי" });
  });
});

describe("typedNumber", () => {
  it("is null until the text is a whole number of its kind", () => {
    expect(typedNumber("sprint_5m", "1.")).toBe(1);
    expect(typedNumber("sprint_5m", "-")).toBeNull();
    expect(typedNumber("notes", "5")).toBeNull();
  });
});

describe("formChanges", () => {
  it("holds only what moved, a cleared field as null", () => {
    const saved = { ...EMPTY, sprint_5m: "1.12", notes: "טוב" };
    const now = { ...saved, sprint_5m: "", sprint_10m: "1.9", notes: "טוב " };
    expect(formChanges(saved, now)).toEqual({ changes: { sprint_5m: null, sprint_10m: 1.9 }, problems: {} });
  });

  it("names the fields that cannot be saved", () => {
    expect(formChanges(EMPTY, { ...EMPTY, sprint_5m: "x" })).toEqual({
      changes: {},
      problems: { sprint_5m: "צריך להיות מספר" },
    });
  });
});
