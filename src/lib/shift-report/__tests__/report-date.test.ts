import { describe, expect, it } from "vitest";
import {
  REPORT_WINDOW_DAYS,
  defaultReportDate,
  editableReportDates,
  facilityStatement,
  isCleaningDay,
  isEditableReportDate,
  reportDateFromParam,
  reportDayNames,
} from "../report-date";

describe("defaultReportDate", () => {
  it("is yesterday in the morning, when coaches fill in the evening before", () => {
    expect(defaultReportDate("2026-12-04", 9 * 60)).toBe("2026-12-03");
    expect(defaultReportDate("2026-12-04", 11 * 60 + 59)).toBe("2026-12-03");
  });

  it("is today from noon", () => {
    expect(defaultReportDate("2026-12-04", 12 * 60)).toBe("2026-12-04");
    expect(defaultReportDate("2026-12-04", 21 * 60)).toBe("2026-12-04");
  });
});

describe("editableReportDates", () => {
  it("is today and the six days before it, newest first", () => {
    expect(REPORT_WINDOW_DAYS).toBe(7);
    expect(editableReportDates("2026-12-02")).toEqual([
      "2026-12-02",
      "2026-12-01",
      "2026-11-30",
      "2026-11-29",
      "2026-11-28",
      "2026-11-27",
      "2026-11-26",
    ]);
  });

  it("stops at the window's edge and never takes a future day", () => {
    expect(isEditableReportDate("2026-11-26", "2026-12-02")).toBe(true);
    expect(isEditableReportDate("2026-11-25", "2026-12-02")).toBe(false);
    expect(isEditableReportDate("2026-12-03", "2026-12-02")).toBe(false);
  });
});

describe("reportDateFromParam", () => {
  it("takes any day in the window", () => {
    expect(reportDateFromParam("2026-12-03", "2026-12-04", 20 * 60)).toBe("2026-12-03");
    expect(reportDateFromParam("2026-12-04", "2026-12-04", 9 * 60)).toBe("2026-12-04");
    expect(reportDateFromParam("2026-11-28", "2026-12-04", 20 * 60)).toBe("2026-11-28");
  });

  it("falls back to the default for anything else", () => {
    expect(reportDateFromParam("2026-11-27", "2026-12-04", 20 * 60)).toBe("2026-12-04");
    expect(reportDateFromParam(undefined, "2026-12-04", 9 * 60)).toBe("2026-12-03");
    expect(reportDateFromParam("junk", "2026-12-04", 9 * 60)).toBe("2026-12-03");
  });
});

describe("reportDayNames", () => {
  it("names today, yesterday, and an older day by its weekday and date", () => {
    expect(reportDayNames("2026-12-04", "2026-12-04")).toEqual({ label: "היום", dayName: "היום" });
    expect(reportDayNames("2026-12-03", "2026-12-04")).toEqual({ label: "אתמול, 3.12", dayName: "אתמול" });
    expect(reportDayNames("2026-11-30", "2026-12-04")).toEqual({ label: "יום ב׳, 30.11", dayName: "יום ב׳, 30.11" });
  });
});

describe("isCleaningDay", () => {
  it("is Monday, Wednesday and Friday", () => {
    expect(isCleaningDay("2026-11-30")).toBe(true);
    expect(isCleaningDay("2026-12-02")).toBe(true);
    expect(isCleaningDay("2026-12-04")).toBe(true);
  });

  it("is no other day", () => {
    for (const date of ["2026-12-01", "2026-12-03", "2026-12-05", "2026-12-06"]) {
      expect(isCleaningDay(date)).toBe(false);
    }
  });
});

describe("facilityStatement", () => {
  it("adds the cleaning only on a cleaning day", () => {
    expect(facilityStatement("2026-12-02")).toBe("המתקן נשאר נקי ומסודר, וניקיתי אותו היום");
    expect(facilityStatement("2026-12-03")).toBe("המתקן נשאר נקי ומסודר");
  });
});
