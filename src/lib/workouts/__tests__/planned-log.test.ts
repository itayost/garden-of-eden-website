import { describe, expect, test } from "vitest";

import { hasTarget, oneTapMeasures, plannedMeasures, type PlannedTarget } from "@/lib/workouts/planned-log";

const target = (o: Partial<PlannedTarget> = {}): PlannedTarget => ({
  target_sets: null,
  target_reps_he: null,
  target_load_he: null,
  target_reps: null,
  target_weight_kg: null,
  target_duration_seconds: null,
  target_distance_m: null,
  ...o,
});

test("hasTarget: anything the coach wrote", () => {
  expect(hasTarget(target())).toBe(false);
  expect(hasTarget(target({ target_reps_he: "עד כשל" }))).toBe(true);
  expect(hasTarget(target({ target_sets: 3 }))).toBe(true);
});

describe("plannedMeasures", () => {
  test("numbers are taken as they are", () => {
    expect(plannedMeasures(target({ target_sets: 4, target_reps: 8, target_weight_kg: 14 }))).toEqual({
      sets: 4, reps: 8, weight_kg: 14, duration_seconds: null, distance_m: null,
    });
  });

  test.each([
    ["8", { reps: 8 }],
    ["8 לצד", { reps: 8 }],
    ["10 חזרות", { reps: 10 }],
    ["6 לכל רגל", { reps: 6 }],
    ["15 שנ׳", { duration_seconds: 15 }],
    ["30 שניות", { duration_seconds: 30 }],
    ["2 דקות", { duration_seconds: 120 }],
    ["20 מ׳", { distance_m: 20 }],
  ])("reads %s", (words, expected) => {
    expect(plannedMeasures(target({ target_reps_he: words }))).toMatchObject({ reps: null, ...expected });
  });

  test.each(["8-10", "עד כשל", "מקסימום", "5+5", "0", "12345"])("never guesses %s", (words) => {
    expect(plannedMeasures(target({ target_reps_he: words }))).toEqual({
      sets: null, reps: null, weight_kg: null, duration_seconds: null, distance_m: null,
    });
  });

  test("the words win over a number behind them", () => {
    expect(plannedMeasures(target({ target_reps_he: "8-10", target_reps: 8 })).reps).toBeNull();
  });

  test.each([["14 ק״ג", 14], ['22.5 ק"ג', 22.5], ["10 קג", 10], ["RPE 7", null], ["90%", null], ["2 משקולות", null]])(
    "load %s",
    (words, kg) => {
      expect(plannedMeasures(target({ target_load_he: words })).weight_kg).toBe(kg);
    },
  );
});

describe("oneTapMeasures", () => {
  const machine = { tracks_weight: false, tracks_reps: false, tracks_duration: false, tracks_distance: false };

  test("nothing to go by without a target", () => {
    expect(oneTapMeasures(target(), null)).toBeNull();
  });

  test("off the machines, words are enough", () => {
    expect(oneTapMeasures(target({ target_reps_he: "עד כשל" }), null)).toMatchObject({ reps: null });
  });

  test("a machine that records weight asks when the coach named none", () => {
    const press = { ...machine, tracks_weight: true, tracks_reps: true };
    expect(oneTapMeasures(target({ target_sets: 3, target_reps: 10 }), press)).toBeNull();
    expect(oneTapMeasures(target({ target_sets: 3, target_reps: 10, target_weight_kg: 40 }), press)).toMatchObject({ weight_kg: 40 });
    expect(oneTapMeasures(target({ target_reps_he: "8-10", target_weight_kg: 40 }), press)).toBeNull();
  });

  test("a treadmill is told by its time or its distance", () => {
    const treadmill = { ...machine, tracks_duration: true, tracks_distance: true };
    expect(oneTapMeasures(target({ target_duration_seconds: 600 }), treadmill)).toMatchObject({ duration_seconds: 600 });
    expect(oneTapMeasures(target({ target_distance_m: 400 }), treadmill)).toMatchObject({ distance_m: 400 });
    expect(oneTapMeasures(target({ target_sets: 1 }), treadmill)).toBeNull();
  });
});
