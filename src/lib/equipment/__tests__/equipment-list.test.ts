import { describe, expect, it } from "vitest";
import { exercisesText, measuredText, weightRangeText } from "../equipment-list";

const flags = (on: string[]) => ({
  tracks_weight: on.includes("weight"),
  tracks_reps: on.includes("reps"),
  tracks_duration: on.includes("duration"),
  tracks_distance: on.includes("distance"),
});

describe("measuredText", () => {
  it("names what the machine measures, in the form's order", () => {
    expect(measuredText(flags(["reps", "weight"]))).toBe("משקל, חזרות");
    expect(measuredText(flags(["distance", "duration"]))).toBe("זמן, מרחק");
    expect(measuredText(flags([]))).toBe("");
  });
});

describe("weightRangeText", () => {
  const range = (weight_min_kg: number | null, weight_max_kg: number | null, tracks_weight = true) =>
    weightRangeText({ tracks_weight, weight_min_kg, weight_max_kg });

  it("says the range, or the one end that is known", () => {
    expect(range(20, 120)).toBe('20 עד 120 ק"ג');
    expect(range(null, 80)).toBe('עד 80 ק"ג');
    expect(range(2.5, null)).toBe('מ-2.5 ק"ג');
    expect(range(0, 60)).toBe('0 עד 60 ק"ג');
  });

  it("says nothing with no range, or on a machine with no weight", () => {
    expect(range(null, null)).toBeNull();
    expect(range(20, 120, false)).toBeNull();
  });
});

describe("exercisesText", () => {
  it("counts in Hebrew", () => {
    expect([exercisesText(1), exercisesText(6)]).toEqual(["תרגיל אחד", "6 תרגילים"]);
  });
});
