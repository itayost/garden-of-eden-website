import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  EQUIPMENT_KIND_KEYS,
  EXERCISE_CATEGORIES,
  MOVEMENT_PATTERN_KEYS,
  equipmentKindsText,
  guidanceText,
  isEquipmentKind,
  isExerciseLevel,
  isMovementPattern,
  orderCategories,
  searchTerm,
} from "../exercise-options";

const MIGRATIONS = "supabase/migrations";
const fields = readFileSync(`${MIGRATIONS}/20261223200000_exercise_library_fields.sql`, "utf8");
const seed = readFileSync(`${MIGRATIONS}/20261223200100_exercise_library_seed.sql`, "utf8");

/** The quoted words between two marks of a file. */
const quoted = (text: string, from: string, to: string) => {
  const start = text.indexOf(from) + from.length;
  return [...text.slice(start, text.indexOf(to, start)).matchAll(/'([^']+)'/g)].map((match) => match[1]);
};

describe("the stored keys", () => {
  it("are the ones the database allows", () => {
    expect(quoted(fields, "movement_pattern IN (", "))").sort()).toEqual([...MOVEMENT_PATTERN_KEYS].sort());
    expect(quoted(fields, "equipment_kinds <@ ARRAY[", "]").sort()).toEqual([...EQUIPMENT_KIND_KEYS].sort());
  });

  it("name every category the seed files exercises under", () => {
    for (const category of EXERCISE_CATEGORIES) expect(seed).toContain(`'${category}'`);
  });

  it("are recognised, and nothing else is", () => {
    expect(isMovementPattern("squat")).toBe(true);
    expect(isMovementPattern("toString")).toBe(false);
    expect(isEquipmentKind("kb")).toBe(true);
    expect(isEquipmentKind("")).toBe(false);
    expect(isExerciseLevel(3)).toBe(true);
    expect(isExerciseLevel(4)).toBe(false);
    expect(isExerciseLevel("1")).toBe(false);
  });
});

describe("equipmentKindsText", () => {
  it("names the kinds in the list's order", () => {
    expect(equipmentKindsText(["kb", "db"])).toBe("משקולות יד, קטלבל");
  });
  it("is empty when nothing is set", () => {
    expect(equipmentKindsText([])).toBe("");
  });
});

describe("guidanceText", () => {
  it("says what there is to look at", () => {
    expect(guidanceText({ videoUrl: "https://youtu.be/a", cuesHe: "גב ישר" })).toBe("סרטון והוראות");
    expect(guidanceText({ videoUrl: "https://youtu.be/a", cuesHe: null })).toBe("סרטון");
    expect(guidanceText({ videoUrl: null, cuesHe: "גב ישר" })).toBe("הוראות");
    expect(guidanceText({ videoUrl: null, cuesHe: null })).toBe("אין");
  });
});

describe("orderCategories", () => {
  it("keeps the library's order and puts what staff added last, once each", () => {
    const list = orderCategories(["שוערים", "ניידות", "אגרוף", "שוערים"]);
    expect(list.slice(0, 12)).toEqual([...EXERCISE_CATEGORIES]);
    expect(list.slice(12)).toEqual(["אגרוף", "שוערים"]);
  });
});

describe("searchTerm", () => {
  it("drops what would break the filter", () => {
    expect(searchTerm("  chest (cable), 50%_ ")).toBe("chest cable 50");
    expect(searchTerm('"*\\')).toBe("");
  });
});
