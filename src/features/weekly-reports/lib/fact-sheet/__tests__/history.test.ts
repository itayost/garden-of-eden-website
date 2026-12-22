import { describe, expect, test } from "vitest";
import type { RosterAttendance } from "@/lib/attendance/types";
import { missesArboxDays, nextTraining, nextTrainingRange, trainingsSoFar } from "../history";

const WEEK_END = "2026-11-19";

const row = (date: string, overrides: Partial<RosterAttendance> = {}): RosterAttendance => ({
  date,
  startTime: "17:00",
  focus: "אימון התקפה",
  slotId: `slot-${date}`,
  counts: true,
  lateCancel: false,
  trainerFirstNames: ["יוסי"],
  ...overrides,
});

describe("trainingsSoFar", () => {
  test("counts days trained once, up to the week's end, and names the first month", () => {
    const roster = [
      row("2026-09-06"),
      row("2026-09-06", { startTime: "19:00" }),
      row("2026-10-04"),
      row("2026-11-15"),
      row("2026-11-16", { lateCancel: true }),
      row("2026-11-17", { counts: false }),
      row("2026-11-22"),
    ];
    expect(trainingsSoFar(roster, WEEK_END)).toEqual({ count: 3, since: "ספטמבר" });
  });

  test("fewer than three days are not worth a number", () => {
    expect(trainingsSoFar([row("2026-11-01"), row("2026-11-15")], WEEK_END)).toBeNull();
    expect(trainingsSoFar([], WEEK_END)).toBeNull();
  });

  test("a first training a year back carries its year", () => {
    const roster = [row("2025-09-07"), row("2026-10-04"), row("2026-11-15")];
    expect(trainingsSoFar(roster, WEEK_END)?.since).toBe("ספטמבר 2025");
  });
});

describe("missesArboxDays", () => {
  test("is true only for an Arbox day the calendar has no training on", () => {
    expect(missesArboxDays([row("2026-11-15")], ["2026-11-15"])).toBe(false);
    expect(missesArboxDays([row("2026-11-15")], ["2026-11-15", "2026-11-16"])).toBe(true);
    expect(missesArboxDays([row("2026-11-15", { counts: false })], ["2026-11-15"])).toBe(true);
    expect(missesArboxDays([], [])).toBe(false);
  });
});

describe("nextTraining", () => {
  test("covers the Sunday to Saturday after the report", () => {
    expect(nextTrainingRange(WEEK_END)).toEqual({ from: "2026-11-22", to: "2026-11-28" });
  });

  test("is the first booked one, without the coach", () => {
    const roster = [row("2026-11-26"), row("2026-11-24"), row("2026-11-23", { counts: false }), row("2026-11-21"), row("2026-11-30")];
    expect(nextTraining(roster, WEEK_END, "2026-11-20")).toEqual({
      date: "2026-11-24",
      weekday: "יום שלישי",
      focus: "אימון התקפה",
    });
  });

  test("a sheet rebuilt later never names a day that passed", () => {
    expect(nextTraining([row("2026-11-24")], WEEK_END, "2026-11-25")).toBeNull();
  });
});
