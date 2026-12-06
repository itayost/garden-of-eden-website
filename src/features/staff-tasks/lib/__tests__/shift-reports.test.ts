import { describe, expect, it } from "vitest";
import {
  missingReportDays,
  teamReportRows,
  unreviewedAutoEnded,
  type ShiftRow,
} from "../rules/shift-reports";

const TODAY = "2026-12-04";

function shift(id: string, trainer: string, start: string, end: string | null, auto = false): ShiftRow {
  return { id, trainer_id: trainer, trainer_name: trainer, start_time: start, end_time: end, auto_ended: auto };
}

describe("missingReportDays", () => {
  it("owes one report per Israel day with an ended shift and no report", () => {
    const shifts = [
      shift("1", "yoav", "2026-12-03T14:00:00Z", "2026-12-03T19:10:00Z"),
      shift("2", "yoav", "2026-11-30T14:00:00Z", "2026-11-30T18:45:00Z"),
      shift("3", "yoav", "2026-12-02T14:00:00Z", "2026-12-02T19:00:00Z"),
    ];
    const reports = [{ trainer_id: "yoav", report_date: "2026-12-02" }];
    expect(missingReportDays(shifts, reports, TODAY).map((d) => d.date)).toEqual(["2026-11-30", "2026-12-03"]);
  });

  it("reads the day in Israel time: a shift starting 23:30 UTC belongs to the next Israel day", () => {
    const shifts = [shift("1", "yoav", "2026-12-02T23:30:00Z", "2026-12-03T01:00:00Z")];
    expect(missingReportDays(shifts, [], TODAY).map((d) => d.date)).toEqual(["2026-12-03"]);
  });

  it("does not ask for a day whose shift is still open", () => {
    const shifts = [
      shift("1", "yoav", "2026-12-04T06:00:00Z", "2026-12-04T08:00:00Z"),
      shift("2", "yoav", "2026-12-04T12:00:00Z", null),
    ];
    expect(missingReportDays(shifts, [], TODAY)).toEqual([]);
  });

  it("stops asking after the lookback window", () => {
    const shifts = [
      shift("1", "yoav", "2026-11-28T10:00:00Z", "2026-11-28T12:00:00Z"),
      shift("2", "yoav", "2026-11-27T10:00:00Z", "2026-11-27T12:00:00Z"),
    ];
    expect(missingReportDays(shifts, [], TODAY).map((d) => d.date)).toEqual(["2026-11-28"]);
  });

  it("spans two shifts of one day from the first start to the last end", () => {
    const shifts = [
      shift("1", "yoav", "2026-12-03T05:00:00Z", "2026-12-03T08:00:00Z"),
      shift("2", "yoav", "2026-12-03T14:00:00Z", "2026-12-03T19:00:00Z"),
    ];
    expect(missingReportDays(shifts, [], TODAY)).toEqual([
      { trainerId: "yoav", date: "2026-12-03", firstStart: "2026-12-03T05:00:00Z", lastEnd: "2026-12-03T19:00:00Z" },
    ]);
  });
});

describe("teamReportRows", () => {
  it("counts worked and reported days per trainer, the most missing first", () => {
    const shifts = [
      shift("1", "maya", "2026-12-03T14:00:00Z", "2026-12-03T19:00:00Z"),
      shift("2", "uri", "2026-12-03T14:00:00Z", "2026-12-03T19:00:00Z"),
      shift("3", "uri", "2026-12-02T14:00:00Z", "2026-12-02T19:00:00Z"),
      shift("4", "uri", "2026-12-04T12:00:00Z", null),
    ];
    const reports = [{ trainer_id: "maya", report_date: "2026-12-03" }];
    expect(teamReportRows(shifts, reports, TODAY)).toEqual([
      { trainerId: "uri", name: "uri", shiftDays: 2, reportedDays: 0 },
      { trainerId: "maya", name: "maya", shiftDays: 1, reportedDays: 1 },
    ]);
  });
});

describe("unreviewedAutoEnded", () => {
  it("lists auto-ended shifts in the window that no change request names, newest first", () => {
    const shifts = [
      shift("a", "yoav", "2026-12-02T14:00:00Z", "2026-12-02T21:59:00Z", true),
      shift("b", "yoav", "2026-12-03T14:00:00Z", "2026-12-03T21:59:00Z", true),
      shift("c", "yoav", "2026-12-01T14:00:00Z", "2026-12-01T21:59:00Z", true),
      shift("d", "yoav", "2026-12-03T05:00:00Z", "2026-12-03T08:00:00Z", false),
      shift("e", "yoav", "2026-11-27T14:00:00Z", "2026-11-27T21:59:00Z", true),
    ];
    expect(unreviewedAutoEnded(shifts, new Set(["c"]), TODAY).map((s) => s.id)).toEqual(["b", "a"]);
  });
});
