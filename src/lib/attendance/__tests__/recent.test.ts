import { describe, expect, it } from "vitest";

import { frozenOn, recentAttendance } from "../recent";
import type { RosterAttendance } from "../types";

const NOW = { date: "2026-12-09", minutes: 17 * 60 + 30 };

function row(date: string, over: Partial<RosterAttendance> = {}): RosterAttendance {
  return {
    date,
    startTime: "17:00:00",
    focus: null,
    slotId: `slot-${date}`,
    counts: true,
    lateCancel: false,
    calledOff: false,
    trainerFirstNames: [],
    ...over,
  };
}

describe("recentAttendance", () => {
  it("takes the latest attended day from the calendar and Arbox together", () => {
    const result = recentAttendance([row("2026-11-20"), row("2026-11-28")], [{ date: "2026-12-01", className: null }], NOW);
    expect(result).toEqual({ lastTrainedOn: "2026-12-01", bookedAhead: false });
  });

  it("does not count a late cancel or a row that does not count", () => {
    const result = recentAttendance(
      [row("2026-11-20"), row("2026-11-25", { lateCancel: true }), row("2026-11-27", { counts: false })],
      [],
      NOW,
    );
    expect(result.lastTrainedOn).toBe("2026-11-20");
  });

  it("counts a Slot today once it started, and one still to come as a booking", () => {
    expect(recentAttendance([row("2026-12-09", { startTime: "17:00:00" })], [], NOW)).toEqual({
      lastTrainedOn: "2026-12-09",
      bookedAhead: false,
    });
    expect(recentAttendance([row("2026-12-09", { startTime: "18:00:00" })], [], NOW)).toEqual({
      lastTrainedOn: null,
      bookedAhead: true,
    });
  });

  it("is booked ahead only on a row still on the Roster", () => {
    expect(recentAttendance([row("2026-12-12", { counts: false })], [], NOW).bookedAhead).toBe(false);
    expect(recentAttendance([row("2026-12-12", { lateCancel: true })], [], NOW).bookedAhead).toBe(false);
    expect(recentAttendance([row("2026-12-12")], [], NOW).bookedAhead).toBe(true);
  });

  it("ignores an Arbox entrance dated after today", () => {
    expect(recentAttendance([], [{ date: "2026-12-10", className: null }], NOW).lastTrainedOn).toBeNull();
  });
});

describe("frozenOn", () => {
  it("holds from the start day through the end day, and while open", () => {
    expect(frozenOn([{ startsOn: "2026-12-01", endsOn: "2026-12-09", endedOn: null }], "2026-12-09")).toBe(true);
    expect(frozenOn([{ startsOn: "2026-12-01", endsOn: "2026-12-08", endedOn: null }], "2026-12-09")).toBe(false);
    expect(frozenOn([{ startsOn: "2026-12-01", endsOn: null, endedOn: null }], "2026-12-09")).toBe(true);
    expect(frozenOn([{ startsOn: "2026-12-10", endsOn: null, endedOn: null }], "2026-12-09")).toBe(false);
  });

  it("stops on an early end", () => {
    expect(frozenOn([{ startsOn: "2026-12-01", endsOn: "2026-12-31", endedOn: "2026-12-05" }], "2026-12-09")).toBe(false);
    expect(frozenOn([{ startsOn: "2026-12-01", endsOn: null, endedOn: "2026-12-09" }], "2026-12-09")).toBe(true);
  });
});
