import { describe, it, expect } from "vitest";
import { weeklyReportsSummary } from "../weekly-report-summary";
import { MAX_SUMMARY_LENGTH } from "../summary-length";

describe("weeklyReportsSummary", () => {
  it("is empty when no report was sent", () => {
    expect(weeklyReportsSummary([], "דני")).toBe("");
  });

  it("uses the parent text with the first name filled in, headed by its week", () => {
    const text = weeklyReportsSummary(
      [{ weekStart: "2026-12-11", parentText: "השבוע {שם} הגיע לשני אימונים.", playerText: "{שם}, שבוע חזק." }],
      "דני",
    );
    expect(text).toBe("דוח שבועי 11.12 עד 17.12:\nהשבוע דני הגיע לשני אימונים.");
  });

  it("falls back to the player text when the parent text is empty", () => {
    const text = weeklyReportsSummary(
      [{ weekStart: "2026-12-11", parentText: "  ", playerText: "{שם}, שבוע חזק." }],
      "דני",
    );
    expect(text).toBe("דוח שבועי 11.12 עד 17.12:\nדני, שבוע חזק.");
  });

  it("leaves out a report with no text at all", () => {
    const text = weeklyReportsSummary(
      [
        { weekStart: "2026-12-04", parentText: null, playerText: null },
        { weekStart: "2026-12-11", parentText: "שבוע טוב.", playerText: null },
      ],
      "דני",
    );
    expect(text).toBe("דוח שבועי 11.12 עד 17.12:\nשבוע טוב.");
  });

  it("puts the weeks in date order, oldest first", () => {
    const text = weeklyReportsSummary(
      [
        { weekStart: "2026-12-11", parentText: "שני.", playerText: null },
        { weekStart: "2026-11-27", parentText: "ראשון.", playerText: null },
      ],
      "דני",
    );
    expect(text).toBe("דוח שבועי 27.11 עד 3.12:\nראשון.\n\nדוח שבועי 11.12 עד 17.12:\nשני.");
  });

  it("keeps the newest weeks that fit when all of them would be too long to save", () => {
    const long = "א".repeat(4_000);
    const text = weeklyReportsSummary(
      [
        { weekStart: "2026-11-27", parentText: `ישן ${long}`, playerText: null },
        { weekStart: "2026-12-04", parentText: `אמצע ${long}`, playerText: null },
        { weekStart: "2026-12-11", parentText: `חדש ${long}`, playerText: null },
      ],
      "דני",
    );
    expect(text.length).toBeLessThanOrEqual(MAX_SUMMARY_LENGTH);
    expect(text).not.toContain("ישן");
    expect(text.indexOf("אמצע")).toBeLessThan(text.indexOf("חדש"));
  });
});
