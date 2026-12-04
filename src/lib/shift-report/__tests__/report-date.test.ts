import { describe, expect, it } from "vitest";
import { defaultReportDate, editableReportDates, reportDateFromParam } from "../report-date";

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
  it("is today and yesterday", () => {
    expect(editableReportDates("2026-12-01")).toEqual(["2026-12-01", "2026-11-30"]);
  });
});

describe("reportDateFromParam", () => {
  it("takes today or yesterday", () => {
    expect(reportDateFromParam("2026-12-03", "2026-12-04", 20 * 60)).toBe("2026-12-03");
    expect(reportDateFromParam("2026-12-04", "2026-12-04", 9 * 60)).toBe("2026-12-04");
  });

  it("falls back to the default for anything else", () => {
    expect(reportDateFromParam("2026-12-01", "2026-12-04", 20 * 60)).toBe("2026-12-04");
    expect(reportDateFromParam(undefined, "2026-12-04", 9 * 60)).toBe("2026-12-03");
    expect(reportDateFromParam("junk", "2026-12-04", 9 * 60)).toBe("2026-12-03");
  });
});
