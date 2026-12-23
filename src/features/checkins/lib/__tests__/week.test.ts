import { describe, expect, it } from "vitest";
import type { Checkin } from "../checkin";
import { checkinWeek } from "../week";

const checkin = (date: string, sleepHours: number, energy: Checkin["energy"], soreness = false): Checkin => ({
  date,
  sleepHours,
  energy,
  soreness,
});

describe("checkinWeek", () => {
  const week = checkinWeek(
    [checkin("2026-12-21", 8, 4), checkin("2026-12-20", 6.5, 3, true), checkin("2026-12-16", 7, 4), checkin("2026-12-15", 3, 1, true)],
    "2026-12-22",
  );
  it("covers seven days up to today, oldest first, with gaps", () => {
    expect(week.days.map((d) => d.date.slice(8))).toEqual(["16", "17", "18", "19", "20", "21", "22"]);
    expect(week.days.filter((d) => d.checkin === null)).toHaveLength(4);
  });
  it("averages only the answered days of the week", () => {
    expect(week).toMatchObject({ sleep: 7.2, energy: 3.7, soreOn: ["2026-12-20"] });
  });
  it("has no averages when nothing was answered", () => {
    expect(checkinWeek([], "2026-12-22")).toMatchObject({ sleep: null, energy: null, soreOn: [] });
  });
});
