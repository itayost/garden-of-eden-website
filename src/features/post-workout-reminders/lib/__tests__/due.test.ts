import { describe, expect, it } from "vitest";
import type { RosterSlot } from "@/lib/shift-report/roster";
import { dueReminders, reminderCandidates, reminderWindowOpen, type EndedShift } from "../due";

const COACH = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function row(trainee_id: string | null, patch: Partial<RosterSlot["trainees"][number]> = {}) {
  return { trainee_id, trainee_name: "שם", order_index: 0, cancelled_at: null, removed_at: null, ...patch };
}

function slot(start_time: string, trainerIds: string[], trainees: RosterSlot["trainees"], called_off_at: string | null = null): RosterSlot {
  return { start_time, called_off_at, trainers: trainerIds.map((trainer_id) => ({ trainer_id })), trainees };
}

/** A shift of `trainerId` that ended at "HH:MM". */
function ended(trainerId: string, clock: string): EndedShift {
  const [h, m] = clock.split(":").map(Number);
  return { trainerId, endedMinutes: h * 60 + m };
}

const ids = (list: { traineeId: string }[]) => list.map((d) => d.traineeId);

describe("reminderCandidates", () => {
  it("is empty while no shift has ended and no report is filed", () => {
    expect(reminderCandidates([], [slot("17:00:00", [COACH], [row("t1")])], [])).toEqual([]);
  });

  it("takes the trainees on the coach's Slots that started well before the end of the shift", () => {
    const slots = [
      slot("17:00:00", [COACH], [row("t1"), row("t2")]),
      slot("19:30:00", [COACH], [row("t3")]),
      slot("17:00:00", [OTHER], [row("t4")]),
    ];
    expect(reminderCandidates([ended(COACH, "19:00")], slots, [])).toEqual([
      { traineeId: "t1", trainerId: COACH },
      { traineeId: "t2", trainerId: COACH },
    ]);
  });

  it("counts a Slot only once it started at least half an hour before the shift ended", () => {
    const slots = [slot("18:30:00", [COACH], [row("t1")]), slot("18:45:00", [COACH], [row("t2")]), slot("19:00:00", [COACH], [row("t3")])];
    expect(ids(reminderCandidates([ended(COACH, "19:00")], slots, []))).toEqual(["t1"]);
  });

  it("does not remind an 11:00 Slot when the morning shift is auto-ended at 11:00", () => {
    const slots = [slot("09:00:00", [COACH], [row("t1")]), slot("11:00:00", [COACH], [row("t2")])];
    expect(ids(reminderCandidates([ended(COACH, "11:00")], slots, []))).toEqual(["t1"]);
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
    expect(ids(reminderCandidates([ended(COACH, "20:00")], slots, []))).toEqual(["t4"]);
  });

  it("takes every trainee of a filed Shift report, shift or not", () => {
    expect(reminderCandidates([], [], [{ trainerId: COACH, traineeIds: ["t5", "t6"] }])).toEqual([
      { traineeId: "t5", trainerId: COACH },
      { traineeId: "t6", trainerId: COACH },
    ]);
  });

  it("lists a trainee once even with two coaches and a report, under the first coach", () => {
    const slots = [slot("17:00:00", [COACH, OTHER], [row("t1")])];
    const candidates = reminderCandidates(
      [ended(COACH, "20:00"), ended(OTHER, "20:00")],
      slots,
      [{ trainerId: OTHER, traineeIds: ["t1"] }],
    );
    expect(candidates).toEqual([{ traineeId: "t1", trainerId: COACH }]);
  });
});

describe("dueReminders", () => {
  it("skips who already filled the form today, was already reminded, or is not an active trainee", () => {
    const candidates = ["t1", "t2", "t3", "outsider"].map((traineeId) => ({ traineeId, trainerId: COACH }));
    const due = dueReminders(candidates, {
      eligible: new Set(["t1", "t2", "t3"]),
      filled: new Set(["t1"]),
      reminded: new Set(["t2"]),
    });
    expect(ids(due)).toEqual(["t3"]);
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
