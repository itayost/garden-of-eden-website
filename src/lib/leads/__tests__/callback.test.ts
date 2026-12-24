import { describe, expect, it } from "vitest";
import {
  callbackColumns,
  callbackDays,
  callbackOf,
  callbackProblem,
  callbackWhen,
  canHaveCallback,
  defaultCallbackDay,
  isLateCallback,
} from "../callback";

// A Thursday.
const TODAY = "2026-12-24";

describe("callbackDays", () => {
  it("offers three days with one tap, never a Saturday", () => {
    expect(callbackDays(TODAY)).toEqual([
      { date: "2026-12-24", label: "היום" },
      { date: "2026-12-25", label: "מחר" },
      { date: "2026-12-27", label: "יום ראשון" },
    ]);
    expect(callbackDays("2026-12-25").map((d) => d.label)).toEqual(["היום", "יום ראשון", "יום שני"]);
    expect(callbackDays("2026-12-26").map((d) => d.label)).toEqual(["מחר", "יום שני", "יום שלישי"]);
  });

  it("starts a new reminder on the first day after today", () => {
    expect(defaultCallbackDay(TODAY)).toBe("2026-12-25");
    expect(defaultCallbackDay("2026-12-25")).toBe("2026-12-27");
    expect(defaultCallbackDay("2026-12-26")).toBe("2026-12-27");
  });
});

describe("callbackProblem", () => {
  it("takes today up to a year ahead", () => {
    expect(callbackProblem(TODAY, TODAY)).toBeNull();
    expect(callbackProblem("2027-12-24", TODAY)).toBeNull();
    expect(callbackProblem("2026-12-23", TODAY)).toContain("כבר עבר");
    expect(callbackProblem("2027-12-25", TODAY)).toContain("עד שנה");
  });
});

describe("callbackWhen", () => {
  it("says the day in words and as a date, with the hour when there is one", () => {
    expect(callbackWhen({ on: "2026-12-25", time: "13:00" }, TODAY)).toBe("מחר, יום שישי 25.12, ב-13:00");
    expect(callbackWhen({ on: "2026-12-28", time: null }, TODAY)).toBe("ביום שני 28.12");
    expect(callbackWhen({ on: "2027-01-03", time: null }, TODAY)).toBe("ביום ראשון 3.1.2027");
  });
});

describe("isLateCallback", () => {
  it("is late once its day, or its hour today, has passed", () => {
    expect(isLateCallback({ on: "2026-12-23", time: "17:00" }, TODAY, "08:00")).toBe(true);
    expect(isLateCallback({ on: TODAY, time: "13:00" }, TODAY, "13:00")).toBe(false);
    expect(isLateCallback({ on: TODAY, time: "13:00" }, TODAY, "13:01")).toBe(true);
    expect(isLateCallback({ on: TODAY, time: null }, TODAY, "23:59")).toBe(false);
    expect(isLateCallback({ on: "2026-12-25", time: "07:00" }, TODAY, "08:00")).toBe(false);
  });
});

describe("the lead's columns", () => {
  it("reads the reminder back as it was typed", () => {
    expect(callbackOf({ callback_on: TODAY, callback_time: "13:00:00", callback_note: "x" })).toEqual({
      on: TODAY,
      time: "13:00",
      note: "x",
    });
    expect(callbackOf({ callback_on: null, callback_time: null, callback_note: null })).toBeNull();
  });

  it("stores an empty note as none and cuts a long one", () => {
    const now = new Date("2026-12-24T08:00:00Z");
    expect(callbackColumns({ on: TODAY, time: null, note: "  " }, "u", now)).toEqual({
      callback_on: TODAY,
      callback_time: null,
      callback_note: null,
      callback_set_by: "u",
      callback_set_at: "2026-12-24T08:00:00.000Z",
    });
    expect(callbackColumns({ on: TODAY, time: null, note: "א".repeat(300) }, "u", now).callback_note).toHaveLength(200);
  });

  it("belongs only to a lead still being worked on", () => {
    expect((["new", "callback", "in_progress", "closed", "disqualified"] as const).map(canHaveCallback)).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});
