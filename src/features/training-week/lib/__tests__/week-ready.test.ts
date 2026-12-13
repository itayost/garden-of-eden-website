import { describe, expect, it } from "vitest";
import { WORKOUT_URL, weekReadyMessage, weekReadyText } from "../week-ready";

// 2026-12-17 is a Thursday; its week runs Sunday 12-13 to Saturday 12-19.
const THURSDAY = "2026-12-17";

describe("weekReadyMessage", () => {
  it("opens today for this week", () => {
    expect(weekReadyMessage("2026-12-15", THURSDAY)).toEqual({ weekWords: "לשבוע הזה", openDate: THURSDAY });
  });
  it("names next week by its Sunday and opens it", () => {
    expect(weekReadyMessage("2026-12-23", THURSDAY)).toEqual({ weekWords: "לשבוע שמתחיל ב-20.12", openDate: "2026-12-20" });
  });
});

describe("weekReadyText", () => {
  it("greets by first name and links the day it opens", () => {
    const text = weekReadyText("נועם", weekReadyMessage("2026-12-23", THURSDAY));
    expect(text.startsWith("היי נועם, האימונים שלך לשבוע שמתחיל ב-20.12 מוכנים")).toBe(true);
    expect(text.endsWith(`${WORKOUT_URL}?date=2026-12-20`)).toBe(true);
  });
});
