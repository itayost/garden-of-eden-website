import { describe, expect, it } from "vitest";
import type { RosterAttendance } from "@/lib/attendance/types";
import {
  completedWeeks,
  frozenInWeek,
  startedBy,
  tallyWeek,
  targetForWeek,
  trainingsInWeek,
  weekStartOf,
} from "../week-tally";

const row = (date: string, over: Partial<RosterAttendance> = {}): RosterAttendance => ({
  date,
  startTime: "17:00",
  focus: null,
  slotId: `s-${date}`,
  counts: true,
  lateCancel: false,
  trainerFirstNames: [],
  ...over,
});

// 2026-12-06 is a Sunday; the week runs to Saturday 2026-12-12.
const WEEK = "2026-12-06";

describe("weekStartOf", () => {
  it("gives the Sunday of the week", () => {
    expect(weekStartOf("2026-12-06")).toBe(WEEK);
    expect(weekStartOf("2026-12-10")).toBe(WEEK);
    expect(weekStartOf("2026-12-12")).toBe(WEEK);
    expect(weekStartOf("2026-12-13")).toBe("2026-12-13");
  });
});

describe("completedWeeks", () => {
  it("lists the weeks that ended before today, from the first one", () => {
    expect(completedWeeks("2026-12-06", "2026-12-12", 10)).toEqual([]);
    expect(completedWeeks("2026-12-06", "2026-12-13", 10)).toEqual([WEEK]);
    expect(completedWeeks("2026-12-06", "2026-12-28", 10)).toEqual([WEEK, "2026-12-13", "2026-12-20"]);
  });

  it("stops at the limit", () => {
    expect(completedWeeks("2026-12-06", "2026-12-28", 2)).toEqual([WEEK, "2026-12-13"]);
  });
});

describe("trainingsInWeek", () => {
  it("counts attended Roster rows of the week only", () => {
    const roster = [
      row("2026-12-05"),
      row("2026-12-07"),
      row("2026-12-09"),
      row("2026-12-10", { lateCancel: true }),
      row("2026-12-11", { counts: false }),
      row("2026-12-13"),
    ];
    expect(trainingsInWeek(roster, [], WEEK)).toBe(2);
  });

  it("adds an Arbox entrance only on a day with no attended Roster row", () => {
    const roster = [row("2026-12-07")];
    expect(trainingsInWeek(roster, ["2026-12-07", "2026-12-08", "2026-12-08", "2026-12-14"], WEEK)).toBe(2);
  });
});

describe("startedBy", () => {
  it("counts today's training only once it starts", () => {
    const now = { date: "2026-12-08", minutes: 17 * 60 };
    expect(startedBy(row("2026-12-07"), now)).toBe(true);
    expect(startedBy(row("2026-12-08"), now)).toBe(true);
    expect(startedBy(row("2026-12-08", { startTime: "18:30" }), now)).toBe(false);
  });
});

describe("frozenInWeek", () => {
  it("is true when a Freeze holds any day of the week", () => {
    expect(frozenInWeek([{ startsOn: "2026-12-11", endsOn: "2026-12-20", endedOn: null }], WEEK)).toBe(true);
    expect(frozenInWeek([{ startsOn: "2026-11-01", endsOn: null, endedOn: null }], WEEK)).toBe(true);
  });

  it("stops at an early end and ignores Freezes outside the week", () => {
    expect(frozenInWeek([{ startsOn: "2026-11-01", endsOn: null, endedOn: "2026-12-05" }], WEEK)).toBe(false);
    expect(frozenInWeek([{ startsOn: "2026-12-13", endsOn: null, endedOn: null }], WEEK)).toBe(false);
  });
});

describe("targetForWeek", () => {
  it("asks for the weekly cap only when a capped Plan runs the whole week", () => {
    expect(targetForWeek([{ kind: "subscription", startsOn: "2026-11-01", endsOn: "2026-12-31" }], WEEK)).toBe(2);
    expect(targetForWeek([{ kind: "subscription", startsOn: "2026-12-08", endsOn: "2026-12-31" }], WEEK)).toBe(1);
    expect(targetForWeek([{ kind: "session_card", startsOn: "2026-11-01", endsOn: "2026-12-31" }], WEEK)).toBe(1);
    expect(targetForWeek([], WEEK)).toBe(1);
  });
});

describe("tallyWeek", () => {
  it("meets, excuses or misses the week", () => {
    const base = { roster: [row("2026-12-07")], arboxDates: [], arboxLinked: false, branchIds: [], freezes: [], plans: [] };
    expect(tallyWeek(base, WEEK, true)).toEqual({ trained: 1, target: 1, outcome: "met" });
    expect(tallyWeek({ ...base, roster: [] }, WEEK, true).outcome).toBe("missed");
    expect(tallyWeek({ ...base, roster: [] }, WEEK, false).outcome).toBe("excused");
    const frozen = { ...base, roster: [], freezes: [{ startsOn: "2026-12-01", endsOn: null, endedOn: null }] };
    expect(tallyWeek(frozen, WEEK, true).outcome).toBe("excused");
  });

  it("excuses a week missed only because staff Called off a booked Slot", () => {
    const subscription = [{ kind: "subscription" as const, startsOn: "2026-11-01", endsOn: "2027-01-31" }];
    const calledOff = { ...row("2026-12-09"), counts: false, calledOff: true };
    const week = { roster: [row("2026-12-07"), calledOff], arboxDates: [], arboxLinked: false, branchIds: [], freezes: [], plans: subscription };
    expect(tallyWeek(week, WEEK, true)).toEqual({ trained: 1, target: 2, outcome: "excused" });
    expect(tallyWeek({ ...week, roster: [row("2026-12-07")] }, WEEK, true).outcome).toBe("missed");
  });
});
