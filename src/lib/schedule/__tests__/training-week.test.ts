import { describe, expect, it } from "vitest";
import { copyWeekPlan, matchDayLabel, mayLogSession, teamDayOn, trainingWeekDates, weekDaySummaries, weekTally, weekTallyLabel } from "../training-week";

// 2026-12-13 is a Sunday.
describe("trainingWeekDates", () => {
  it("runs Sunday to Saturday around any day", () => {
    expect(trainingWeekDates("2026-12-16")).toEqual([
      "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19",
    ]);
    expect(trainingWeekDates("2026-12-13")[0]).toBe("2026-12-13");
    expect(trainingWeekDates("2026-12-19")[6]).toBe("2026-12-19");
  });
});

describe("mayLogSession", () => {
  it("opens every day of the current week, a missed day too", () => {
    expect(mayLogSession("2026-12-13", "2026-12-19")).toBe(true);
    expect(mayLogSession("2026-12-19", "2026-12-14")).toBe(true);
  });
  it("keeps an earlier or a later week read only", () => {
    expect(mayLogSession("2026-12-12", "2026-12-13")).toBe(false);
    expect(mayLogSession("2026-12-20", "2026-12-19")).toBe(false);
  });
});

describe("matchDayLabel", () => {
  it("names the days around a game", () => {
    expect(matchDayLabel("2026-12-19", "2026-12-19")).toBe("MD");
    expect(matchDayLabel("2026-12-18", "2026-12-19")).toBe("MD-1");
    expect(matchDayLabel("2026-12-14", "2026-12-19")).toBe("MD-5");
    expect(matchDayLabel("2026-12-21", "2026-12-19")).toBe("MD+2");
  });
  it("names nothing further away or without a game", () => {
    expect(matchDayLabel("2026-12-13", "2026-12-19")).toBeNull();
    expect(matchDayLabel("2026-12-22", "2026-12-19")).toBeNull();
    expect(matchDayLabel("2026-12-19", null)).toBeNull();
  });
});

describe("teamDayOn", () => {
  const week = [
    { what: "", minutes: null, intensity: null },
    { what: "practice", minutes: 90, intensity: 6 },
    { what: "off", minutes: null, intensity: null },
    { what: "", minutes: null, intensity: null },
    { what: "", minutes: null, intensity: null },
    { what: "", minutes: null, intensity: null },
    { what: "game", minutes: 90, intensity: 9 },
  ];
  it("reads the team week by weekday", () => {
    expect(teamDayOn(week, "2026-12-14")).toEqual(week[1]);
    expect(teamDayOn(week, "2026-12-19")?.what).toBe("game");
  });
  it("shows nothing on an empty day, a day off or without an intake", () => {
    expect(teamDayOn(week, "2026-12-13")).toBeNull();
    expect(teamDayOn(week, "2026-12-15")).toBeNull();
    expect(teamDayOn(null, "2026-12-14")).toBeNull();
  });
});

describe("copyWeekPlan", () => {
  const last = [
    { id: "a", session_date: "2026-12-07", slot_id: null },
    { id: "b", session_date: "2026-12-09", slot_id: null },
    { id: "c", session_date: "2026-12-10", slot_id: "slot" },
    { id: "d", session_date: "2026-11-30", slot_id: null },
  ];
  it("copies last week's slotless sessions to the same weekdays", () => {
    expect(copyWeekPlan(last, "2026-12-17", [])).toEqual([
      { sourceId: "a", date: "2026-12-14" },
      { sourceId: "b", date: "2026-12-16" },
    ]);
  });
  it("never overwrites a day already built", () => {
    expect(copyWeekPlan(last, "2026-12-17", ["2026-12-14"])).toEqual([{ sourceId: "b", date: "2026-12-16" }]);
  });
  it("copies one session per day", () => {
    const twice = [...last, { id: "e", session_date: "2026-12-07", slot_id: null }];
    expect(copyWeekPlan(twice, "2026-12-14", []).filter((p) => p.date === "2026-12-14")).toHaveLength(1);
  });
});

describe("weekDaySummaries", () => {
  it("counts each day's sessions and names the game days", () => {
    const sessions = [
      { session_date: "2026-12-14", completed_at: "2026-12-14T18:00:00Z" },
      { session_date: "2026-12-16", completed_at: null },
    ];
    const days = weekDaySummaries("2026-12-15", sessions, null, "2026-12-19");
    expect(days).toHaveLength(7);
    expect(days[1]).toMatchObject({ date: "2026-12-14", built: 1, completed: 1, matchDay: "MD-5" });
    expect(days[3]).toMatchObject({ built: 1, completed: 0, matchDay: "MD-3" });
    expect(days[6]).toMatchObject({ built: 0, matchDay: "MD", team: null });
  });
});

describe("weekTally", () => {
  it("counts built and done sessions", () => {
    const sessions = [
      { session_date: "2026-12-06", completed_at: "2026-12-06T18:00:00Z" },
      { session_date: "2026-12-08", completed_at: null },
    ];
    expect(weekTally(sessions)).toEqual({ built: 2, done: 1 });
    expect(weekTally([])).toEqual({ built: 0, done: 0 });
  });

  it("names a week done out of built, not built, or unknown", () => {
    expect(weekTallyLabel({ built: 3, done: 2 })).toBe("2 מתוך 3");
    expect(weekTallyLabel({ built: 0, done: 0 })).toBe("לא נבנה");
    expect(weekTallyLabel(undefined)).toBe("-");
  });
});
