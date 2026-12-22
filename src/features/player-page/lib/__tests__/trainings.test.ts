import { describe, expect, it } from "vitest";
import type { BuiltSession } from "@/features/training-history/lib/queries";
import type { HistoryEntry, HistoryStatus } from "@/lib/schedule/training-history";
import {
  firstFullMonth,
  isUnchargedCancel,
  lastTrainedDay,
  pastTrainings,
  trainingMonths,
  trainingsLine,
  trainingStats,
  upcomingTrainings,
} from "../trainings";
import { wholeMonths } from "../months";

const TODAY = "2026-12-22";

const entry = (schedule_date: string, status: HistoryStatus): HistoryEntry => ({
  id: schedule_date,
  slot_id: `slot-${schedule_date}`,
  trainee_name: "עומר לוי",
  schedule_date,
  start_time: "17:00",
  branch_id: null,
  location_he: null,
  trainer_names: [],
  cancelled_at: null,
  late_cancel: false,
  removed_at: null,
  called_off: false,
  status,
});

const session = (date: string, overrides: Partial<BuiltSession> = {}): BuiltSession => ({
  id: `session-${date}`,
  slotId: null,
  date,
  done: false,
  exerciseCount: 3,
  ...overrides,
});

const entries = [
  entry("2026-12-31", "upcoming"),
  entry("2026-12-24", "upcoming"),
  entry("2026-12-22", "upcoming"),
  entry("2026-12-17", "attended"),
  entry("2026-12-15", "late_cancel"),
  entry("2026-12-10", "attended"),
];

describe("upcomingTrainings", () => {
  it("lists only what is still to come, the nearest first", () => {
    expect(upcomingTrainings(entries).map((e) => e.id)).toEqual(["2026-12-22", "2026-12-24", "2026-12-31"]);
  });
});

describe("pastTrainings", () => {
  it("lists only what already happened, newest first", () => {
    expect(pastTrainings({ entries, today: TODAY }).map((t) => t.date)).toEqual(["2026-12-17", "2026-12-15", "2026-12-10"]);
  });

  it("adds Arbox entrances by date, once for a day the calendar already has", () => {
    const entrances = [
      { date: "2026-12-10", className: "קבוצתי" },
      { date: "2026-12-15", className: null },
      { date: "2026-12-16", className: "קבוצתי" },
    ];
    // A late cancel is not a training, so an entrance that day still shows.
    expect(pastTrainings({ entries, entrances, today: TODAY }).map((t) => `${t.date} ${t.kind}`)).toEqual([
      "2026-12-17 calendar",
      "2026-12-16 arbox",
      "2026-12-15 calendar",
      "2026-12-15 arbox",
      "2026-12-10 calendar",
    ]);
  });

  it("links a row to the session built for its Slot, unless it has no exercises", () => {
    const sessions = [
      session("2026-12-17", { slotId: "slot-2026-12-17" }),
      session("2026-12-10", { slotId: "slot-2026-12-10", exerciseCount: 0 }),
    ];
    const past = pastTrainings({ entries, sessions, today: TODAY });
    expect(past.map((t) => (t.kind === "calendar" ? t.sessionId : "x"))).toEqual(["session-2026-12-17", null, null]);
  });

  it("lists online workouts for a trainee who trains online, one not done only after its day", () => {
    const sessions = [
      session("2026-12-20", { done: true }),
      session("2026-12-21"),
      session("2026-12-22"),
      session("2026-12-23"),
    ];
    const online = pastTrainings({ entries: [], sessions, trainsOnline: true, today: TODAY });
    expect(online.map((t) => (t.kind === "online" ? `${t.date} ${t.done}` : "x"))).toEqual([
      "2026-12-21 false",
      "2026-12-20 true",
    ]);
    expect(pastTrainings({ entries: [], sessions, today: TODAY })).toEqual([]);
  });
});

describe("lastTrainedDay", () => {
  it("skips cancellations and workouts left undone", () => {
    const past = pastTrainings({
      entries: [entry("2026-12-20", "late_cancel"), entry("2026-12-10", "attended")],
      sessions: [session("2026-12-21")],
      trainsOnline: true,
      today: TODAY,
    });
    expect(lastTrainedDay(past)).toBe("2026-12-10");
    expect(lastTrainedDay([])).toBeNull();
  });
});

describe("isUnchargedCancel", () => {
  it("leaves a late cancel, which used a session, in the list", () => {
    const past = pastTrainings({
      entries: (["attended", "late_cancel", "cancelled", "removed", "called_off"] as const).map((status, i) =>
        entry(`2026-12-0${9 - i}`, status),
      ),
      today: TODAY,
    });
    expect(past.map(isUnchargedCancel)).toEqual([false, false, true, true, true]);
  });
});

describe("trainingStats", () => {
  it("counts each source apart and leaves out what is zero", () => {
    const past = pastTrainings({
      entries,
      entrances: [{ date: "2026-12-16", className: null }],
      sessions: [session("2026-12-20", { done: true }), session("2026-12-19")],
      trainsOnline: true,
      today: TODAY,
    });
    expect(trainingStats(past).map((s) => `${s.key} ${s.value}`)).toEqual(["attended 2", "online 1", "arbox 1", "late 1"]);
  });

  it("reads as a line, one of a kind in words", () => {
    expect(trainingsLine(pastTrainings({ entries, today: TODAY }))).toBe("2 אימונים · ביטול מאוחר אחד");
    expect(trainingsLine([])).toBe("");
  });
});

describe("trainingMonths", () => {
  const past = pastTrainings({
    entries: [...entries, entry("2026-11-26", "attended"), entry("2026-11-24", "cancelled"), entry("2025-12-30", "attended")],
    today: TODAY,
  });

  it("groups by month and counts only the trainings done", () => {
    expect(trainingMonths(past).map((m) => `${m.label}: ${m.trained}/${m.items.length}`)).toEqual([
      "דצמבר 2026: 2/3",
      "נובמבר 2026: 1/2",
      "דצמבר 2025: 1/1",
    ]);
  });

  it("never cuts a month to fit the row count", () => {
    const months = trainingMonths(past);
    expect(wholeMonths(months, 2)).toHaveLength(1);
    expect(wholeMonths(months, 4)).toHaveLength(2);
    expect(wholeMonths(months, 50)).toHaveLength(3);
  });
});

describe("firstFullMonth", () => {
  it("is every month without Arbox, and none when Arbox could not be read", () => {
    expect(firstFullMonth("none", TODAY)! < "2020-01").toBe(true);
    expect(firstFullMonth("failed", TODAY)).toBeNull();
  });

  it("starts after the month the Arbox window cuts into", () => {
    // 60 days back from 22.12, today included, is 24.10.
    expect(firstFullMonth("read", TODAY)).toBe("2026-11");
    // From 30.11 the window starts on 2.10; from 29.11 on 1.10, a whole month.
    expect(firstFullMonth("read", "2026-11-30")).toBe("2026-11");
    expect(firstFullMonth("read", "2026-11-29")).toBe("2026-10");
  });
});
