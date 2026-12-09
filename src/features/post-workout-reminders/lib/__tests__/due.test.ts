import { describe, expect, it } from "vitest";
import type { RosterSlot } from "@/lib/shift-report/roster";
import { dueReminders, reminderWindowOpen, type DueInput } from "../due";

const COACH = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function row(trainee_id: string | null, patch: Partial<RosterSlot["trainees"][number]> = {}) {
  return { trainee_id, trainee_name: "שם", order_index: 0, cancelled_at: null, removed_at: null, ...patch };
}

function slot(start_time: string, trainerIds: string[], trainees: RosterSlot["trainees"], called_off_at: string | null = null): RosterSlot {
  return { start_time, called_off_at, trainers: trainerIds.map((trainer_id) => ({ trainer_id })), trainees };
}

const ALL = new Set(["t1", "t2", "t3", "t4", "t5", "t6", "t7"]);

function input(patch: Partial<DueInput> = {}): DueInput {
  return {
    shifts: [],
    slots: [],
    reports: [],
    eligible: ALL,
    filled: new Set(),
    reminded: new Set(),
    ...patch,
  };
}

describe("dueReminders", () => {
  it("is empty while no shift has ended and no report is filed", () => {
    const slots = [slot("17:00:00", [COACH], [row("t1")])];
    expect(dueReminders(input({ slots }))).toEqual([]);
  });

  it("takes the trainees on the coach's Slots that started by the end of the shift", () => {
    const slots = [
      slot("17:00:00", [COACH], [row("t1"), row("t2")]),
      slot("19:30:00", [COACH], [row("t3")]),
      slot("17:00:00", [OTHER], [row("t4")]),
    ];
    const due = dueReminders(input({ shifts: [{ trainerId: COACH, endedAt: "19:00" }], slots }));
    expect(due).toEqual([
      { traineeId: "t1", trainerId: COACH },
      { traineeId: "t2", trainerId: COACH },
    ]);
  });

  it("counts a Slot only once it started at least half an hour before the shift ended", () => {
    const slots = [slot("18:30:00", [COACH], [row("t1")]), slot("18:45:00", [COACH], [row("t2")]), slot("19:00:00", [COACH], [row("t3")])];
    const due = dueReminders(input({ shifts: [{ trainerId: COACH, endedAt: "19:00" }], slots }));
    expect(due.map((d) => d.traineeId)).toEqual(["t1"]);
  });

  it("does not remind an 11:00 Slot when the morning shift is auto-ended at 11:00", () => {
    const slots = [slot("09:00:00", [COACH], [row("t1")]), slot("11:00:00", [COACH], [row("t2")])];
    const due = dueReminders(input({ shifts: [{ trainerId: COACH, endedAt: "11:00" }], slots }));
    expect(due.map((d) => d.traineeId)).toEqual(["t1"]);
  });

  it("leaves out Called off Slots, cancelled and removed rows and names with no account", () => {
    const slots = [
      slot("16:00:00", [COACH], [row("t1")], "2026-12-09T15:00:00Z"),
      slot("17:00:00", [COACH], [
        row("t2", { cancelled_at: "2026-12-09T08:00:00Z" }),
        row("t3", { removed_at: "2026-12-09T16:00:00Z" }),
        row(null),
        row("t4"),
      ]),
    ];
    const due = dueReminders(input({ shifts: [{ trainerId: COACH, endedAt: "20:00" }], slots }));
    expect(due.map((d) => d.traineeId)).toEqual(["t4"]);
  });

  it("takes every trainee of a filed Shift report, shift or not", () => {
    const due = dueReminders(input({ reports: [{ trainerId: COACH, traineeIds: ["t5", "t6"] }] }));
    expect(due).toEqual([
      { traineeId: "t5", trainerId: COACH },
      { traineeId: "t6", trainerId: COACH },
    ]);
  });

  it("reminds a trainee once even with two coaches and a report", () => {
    const slots = [slot("17:00:00", [COACH, OTHER], [row("t1")])];
    const due = dueReminders(
      input({
        shifts: [
          { trainerId: COACH, endedAt: "20:00" },
          { trainerId: OTHER, endedAt: "20:00" },
        ],
        slots,
        reports: [{ trainerId: OTHER, traineeIds: ["t1"] }],
      }),
    );
    expect(due).toEqual([{ traineeId: "t1", trainerId: COACH }]);
  });

  it("skips who already filled the form today, was already reminded, or is not an active trainee", () => {
    const due = dueReminders(
      input({
        reports: [{ trainerId: COACH, traineeIds: ["t1", "t2", "t3", "outsider"] }],
        filled: new Set(["t1"]),
        reminded: new Set(["t2"]),
      }),
    );
    expect(due.map((d) => d.traineeId)).toEqual(["t3"]);
  });

  it("covers a morning shift and an evening shift of the same coach apart", () => {
    const slots = [slot("09:00:00", [COACH], [row("t1")]), slot("18:00:00", [COACH], [row("t2")])];
    const morningOnly = dueReminders(input({ shifts: [{ trainerId: COACH, endedAt: "11:00" }], slots }));
    expect(morningOnly.map((d) => d.traineeId)).toEqual(["t1"]);
  });
});

describe("reminderWindowOpen", () => {
  const at = (dayOfWeek: number, hour: number) => ({ dayOfWeek, hour, minute: 0, dateStr: "2026-12-09" });

  it("is open on a weekday from 08:00 until 22:00", () => {
    expect(reminderWindowOpen(at(3, 7))).toBe(false);
    expect(reminderWindowOpen(at(3, 8))).toBe(true);
    expect(reminderWindowOpen(at(3, 21))).toBe(true);
    expect(reminderWindowOpen(at(3, 22))).toBe(false);
  });

  it("closes on Friday at 16:00 and stays closed on Saturday", () => {
    expect(reminderWindowOpen(at(5, 15))).toBe(true);
    expect(reminderWindowOpen(at(5, 16))).toBe(false);
    expect(reminderWindowOpen(at(6, 12))).toBe(false);
  });
});
