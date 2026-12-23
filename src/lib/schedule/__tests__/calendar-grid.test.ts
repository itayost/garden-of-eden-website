import { describe, expect, test } from "vitest";

import type { WeekDay } from "@/lib/utils/schedule-week";
import type { ScheduleSlot, SlotTrainee } from "@/types/schedule";
import type { OnDutyBand } from "@/types/weekly-schedule";
import { dutyHours, dutyPeople, hourRows, isUnstaffedByAbsence, slotSeats } from "../calendar-grid";

const band = (startTime: string, endTime: string | null, ...names: string[]): OnDutyBand => ({
  id: `${startTime}-${names.join()}`,
  source: "band",
  startTime,
  endTime,
  trainers: names.map((name) => ({ id: name, name })),
  locationHe: null,
  labelHe: null,
  isStandby: false,
  maxTrainees: null,
  isBookable: false,
});

const slot = (id: string, start_time: string) => ({ id, start_time }) as ScheduleSlot;

const day = (date: string, slots: ScheduleSlot[], bands: OnDutyBand[] = []): WeekDay =>
  ({
    date,
    isBuilt: slots.length > 0,
    slots,
    onDuty: { bands, standby: [], absences: [] },
  }) as unknown as WeekDay;

describe("hourRows", () => {
  test("one row per hour of the week, sorted, with a cell for every day", () => {
    const rows = hourRows([
      day("d1", [slot("a", "17:00:00"), slot("b", "09:30:00")]),
      day("d2", [slot("c", "17:00:00"), slot("d", "17:00:00")]),
    ]);
    expect(rows.map((r) => r.time)).toEqual(["09:30", "17:00"]);
    expect(rows[0].cells.map((c) => c.slots.map((s) => s.id))).toEqual([["b"], []]);
    expect(rows[1].cells.map((c) => c.slots.map((s) => s.id))).toEqual([["a"], ["c", "d"]]);
  });

  test("the standing week shows only on a day nobody built", () => {
    const rows = hourRows([
      day("d1", [slot("a", "17:00:00")], [band("18:00", null, "עדן")]),
      day("d2", [], [band("16:00", "17:00", "יואב")]),
    ]);
    expect(rows.map((r) => r.time)).toEqual(["16:00", "17:00"]);
    expect(rows[0].cells[1].bands).toHaveLength(1);
  });

  test("an empty week has no rows", () => {
    expect(hourRows([day("d1", [])])).toEqual([]);
  });
});

describe("duty of a day", () => {
  test("names each person once and spans the stretches", () => {
    const onDuty = { bands: [band("16:00", "20:00", "עדן"), band("17:00", "21:30", "עדן", "יואב")] };
    expect(dutyPeople(onDuty).map((p) => p.name)).toEqual(["עדן", "יואב"]);
    expect(dutyHours(onDuty)).toBe("16:00 עד 21:30");
  });

  test("an open end, and nobody", () => {
    expect(dutyHours({ bands: [band("18:00", null, "עדן"), band("16:00", "17:00", "יואב")] })).toBe("16:00 והלאה");
    expect(dutyHours({ bands: [] })).toBeNull();
  });
});

describe("isUnstaffedByAbsence", () => {
  const trainers = (...ids: (string | null)[]) =>
    ({ trainers: ids.map((trainer_id) => ({ trainer_id })) }) as unknown as ScheduleSlot;
  const onDuty = { absences: [{ exceptionId: "x", trainerId: "t1", trainerName: "עדן", noteHe: null }] };

  test("only when everyone on the hour is away", () => {
    expect(isUnstaffedByAbsence(trainers("t1"), onDuty)).toBe(true);
    expect(isUnstaffedByAbsence(trainers("t1", "t2"), onDuty)).toBe(false);
    expect(isUnstaffedByAbsence(trainers(null), onDuty)).toBe(false);
    expect(isUnstaffedByAbsence(trainers(), onDuty)).toBe(false);
  });
});

describe("slotSeats", () => {
  const seats = (active: number, max_trainees: number | null, cancelled = 0) =>
    slotSeats({
      max_trainees,
      trainees: [
        ...Array.from({ length: active }, () => ({ cancelled_at: null }) as SlotTrainee),
        ...Array.from({ length: cancelled }, () => ({ cancelled_at: "2026-01-01" }) as SlotTrainee),
      ],
    });

  test("open, full, over and empty", () => {
    expect(seats(6, 8, 2)).toEqual({ label: "6/8 מקומות", state: "open" });
    expect(seats(8, 8)).toEqual({ label: "מלא · 8/8", state: "full" });
    expect(seats(9, 8)).toEqual({ label: "9/8 מקומות", state: "over" });
    expect(seats(0, 8)).toEqual({ label: "אין רשומים", state: "open" });
  });

  test("a slot with no cap counts people", () => {
    expect(seats(1, null).label).toBe("מתאמן אחד");
    expect(seats(3, null).label).toBe("3 מתאמנים");
    expect(seats(0, null).label).toBe("אין רשומים");
  });
});
