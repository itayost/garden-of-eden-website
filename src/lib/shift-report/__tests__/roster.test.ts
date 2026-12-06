import { describe, expect, it } from "vitest";
import { trainerRoster, type RosterSlot } from "../roster";

const ME = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function row(trainee_id: string | null, trainee_name: string, patch: Partial<RosterSlot["trainees"][number]> = {}) {
  return { trainee_id, trainee_name, order_index: 0, cancelled_at: null, removed_at: null, ...patch };
}

const slots: RosterSlot[] = [
  {
    start_time: "18:00:00",
    called_off_at: null,
    trainers: [{ trainer_id: ME }],
    trainees: [row("t2", "אורי לוי"), row("t1", "יואב כהן"), row("t9", "בוטל", { cancelled_at: "2026-12-03T10:00:00Z" })],
  },
  {
    start_time: "17:00:00",
    called_off_at: null,
    trainers: [{ trainer_id: ME }, { trainer_id: OTHER }],
    trainees: [row("t1", "יואב כהן"), row(null, "שם בלי חשבון"), row("t8", "הוסר", { removed_at: "2026-12-03T19:00:00Z" })],
  },
  {
    start_time: "19:00:00",
    called_off_at: null,
    trainers: [{ trainer_id: OTHER }],
    trainees: [row("t5", "של מאמן אחר")],
  },
  {
    start_time: "20:00:00",
    called_off_at: "2026-12-03T20:00:00Z",
    trainers: [{ trainer_id: ME }],
    trainees: [row("t6", "סלוט שבוטל")],
  },
];

describe("trainerRoster", () => {
  it("lists the trainer's slot times, earliest first", () => {
    expect(trainerRoster(slots, ME).times).toEqual(["17:00", "18:00"]);
  });

  it("lists each linked trainee who came once, in slot order", () => {
    expect(trainerRoster(slots, ME).trainees).toEqual([
      { id: "t1", full_name: "יואב כהן" },
      { id: "t2", full_name: "אורי לוי" },
    ]);
  });

  it("is empty for a trainer with no slots", () => {
    expect(trainerRoster(slots, "nobody")).toEqual({ times: [], trainees: [] });
  });
});
