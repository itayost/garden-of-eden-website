import { describe, expect, test } from "vitest";
import { attendanceFacts, sessionFacts } from "../training";
import type { RosterAttendance } from "@/lib/attendance/types";

function row(overrides: Partial<RosterAttendance> = {}): RosterAttendance {
  return {
    date: "2026-11-17",
    startTime: "17:00",
    focus: "מהירות",
    slotId: "slot-1",
    counts: true,
    lateCancel: false,
    trainerFirstNames: ["יוסי"],
    ...overrides,
  };
}

describe("attendanceFacts", () => {
  test("a Roster day and an Arbox entrance on one date are one day, the Roster's", () => {
    const facts = attendanceFacts([row()], [{ date: "2026-11-17", className: "קבוצתי" }]);
    expect(facts.total).toBe(1);
    expect(facts.days).toEqual([
      { date: "2026-11-17", weekday: "יום שלישי", focus: "מהירות", trainers: ["יוסי"], source: "יומן" },
    ]);
  });

  test("an Arbox entrance on another date is its own day", () => {
    const facts = attendanceFacts([row()], [{ date: "2026-11-15", className: "קבוצתי" }]);
    expect(facts.days.map((d) => [d.date, d.source])).toEqual([
      ["2026-11-15", "ארבוקס"],
      ["2026-11-17", "יומן"],
    ]);
    expect(facts.total).toBe(2);
  });

  test("a late cancel is counted and is not a day trained", () => {
    const facts = attendanceFacts([row(), row({ date: "2026-11-18", slotId: "slot-2", lateCancel: true })], []);
    expect(facts.lateCancels).toBe(1);
    expect(facts.total).toBe(1);
  });

  test("a finished online workout is its own day, after the Roster and Arbox on the same date", () => {
    const facts = attendanceFacts(
      [row()],
      [{ date: "2026-11-15", className: "קבוצתי" }],
      ["2026-11-17", "2026-11-15", "2026-11-19", "2026-11-19"],
    );
    expect(facts.days.map((d) => [d.date, d.source])).toEqual([
      ["2026-11-15", "ארבוקס"],
      ["2026-11-17", "יומן"],
      ["2026-11-19", "אונליין"],
    ]);
    expect(facts.days[2]).toEqual({ date: "2026-11-19", weekday: "יום חמישי", focus: null, trainers: [], source: "אונליין" });
    expect(facts.total).toBe(3);
  });

  test("a row that does not count is not a day", () => {
    const facts = attendanceFacts([row({ counts: false })], []);
    expect(facts).toEqual({ total: 0, lateCancels: 0, days: [] });
  });

  test("two Slots on one date are one day with both Focuses and Trainers", () => {
    const facts = attendanceFacts(
      [
        row({ startTime: "18:00", slotId: "slot-2", focus: "כדרור", trainerFirstNames: ["דנה"] }),
        row(),
      ],
      [],
    );
    expect(facts.days).toEqual([
      { date: "2026-11-17", weekday: "יום שלישי", focus: "מהירות, כדרור", trainers: ["יוסי", "דנה"], source: "יומן" },
    ]);
  });

  test("a Trainer's surname never reaches the sheet", () => {
    const facts = attendanceFacts([row({ trainerFirstNames: ["יוסי כהן"] })], []);
    expect(facts.days[0].trainers).toEqual(["יוסי"]);
  });
});

describe("sessionFacts", () => {
  test("one entry per session, one line per exercise", () => {
    const facts = sessionFacts([
      {
        date: "2026-11-16",
        exercises: [
          { name: "סקוואט", category: "כוח", target: "3 סטים × 8" },
          { name: "קפיצות", category: null, target: "" },
        ],
      },
      { date: "2026-11-15", exercises: [] },
    ]);
    expect(facts).toEqual([
      {
        date: "2026-11-16",
        source: "אימון אישי",
        items: ["תרגיל: סקוואט (כוח), 3 סטים × 8", "תרגיל: קפיצות"],
      },
    ]);
  });
});
