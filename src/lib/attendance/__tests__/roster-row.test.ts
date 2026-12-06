import { describe, expect, it } from "vitest";

import { toAttendance, type RosterRead } from "../roster-row";

function raw(over: Partial<RosterRead> = {}, slot: Partial<RosterRead["slot"]> = {}): RosterRead {
  return {
    trainee_id: "t-1",
    slot_id: "slot-1",
    cancelled_at: null,
    late_cancel: false,
    removed_at: null,
    ...over,
    slot: {
      schedule_date: "2026-11-17",
      start_time: "17:00",
      focus_he: "מהירות",
      called_off_at: null,
      trainers: [],
      ...slot,
    },
  };
}

describe("toAttendance", () => {
  it("counts an active row and copies the slot's date, time and focus", () => {
    expect(toAttendance(raw())).toEqual({
      date: "2026-11-17",
      startTime: "17:00",
      focus: "מהירות",
      slotId: "slot-1",
      counts: true,
      lateCancel: false,
      calledOff: false,
      trainerFirstNames: [],
    });
  });

  it("does not count a cancelled row", () => {
    expect(toAttendance(raw({ cancelled_at: "2026-11-16T10:00:00Z" })).counts).toBe(false);
  });

  it("counts a late cancel, and marks it", () => {
    const row = toAttendance(raw({ cancelled_at: "2026-11-17T15:00:00Z", late_cancel: true }));
    expect(row.counts).toBe(true);
    expect(row.lateCancel).toBe(true);
  });

  it("never counts a row on a called-off slot, and marks a live booking there", () => {
    const row = toAttendance(raw({}, { called_off_at: "2026-11-17T18:00:00Z" }));
    expect(row.counts).toBe(false);
    expect(row.calledOff).toBe(true);
    const cancelled = raw({ cancelled_at: "2026-11-16T10:00:00Z" }, { called_off_at: "2026-11-17T18:00:00Z" });
    expect(toAttendance(cancelled).calledOff).toBe(false);
  });

  it("never counts a recorded removal, even one marked late", () => {
    const row = toAttendance(
      raw({ removed_at: "2026-11-17T19:00:00Z", cancelled_at: "2026-11-17T19:00:00Z", late_cancel: true }),
    );
    expect(row.counts).toBe(false);
  });

  it("names the trainers by first word, in the slot's order, dropping blank names", () => {
    const row = toAttendance(
      raw({}, {
        trainers: [
          { trainer_name: "דנה לוי", order_index: 2 },
          { trainer_name: "  ", order_index: 3 },
          { trainer_name: "יוסי כהן", order_index: 1 },
        ],
      }),
    );
    expect(row.trainerFirstNames).toEqual(["יוסי", "דנה"]);
  });

  it("leaves the input untouched", () => {
    const input = raw({}, {
      trainers: [
        { trainer_name: "דנה", order_index: 2 },
        { trainer_name: "יוסי", order_index: 1 },
      ],
    });
    toAttendance(input);
    expect(input.slot.trainers.map((t) => t.trainer_name)).toEqual(["דנה", "יוסי"]);
  });
});
