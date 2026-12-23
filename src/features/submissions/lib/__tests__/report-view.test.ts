import { describe, expect, it } from "vitest";
import type { TrainerShiftReport } from "@/types/database";
import { reportLines, reportTraineeIds, reportView } from "../report-view";

const report = (o: Partial<TrainerShiftReport> = {}) =>
  ({ facility_left_clean: true, facility_cleaned_scheduled: true, training_star_ids: [], ...o }) as TrainerShiftReport;

describe("reportView", () => {
  it("shows only what was reported and names the rest", () => {
    const view = reportView(
      report({
        has_injuries: true,
        injuries_per_trainee: { a: { details: "מתיחה בירך" } },
        injuries_trainee_ids: ["a"],
        training_star_ids: ["b"],
        trainer_notes: " ",
      }),
    );
    expect(view.sections).toEqual([
      { title: "פציעות", attention: true, lines: [{ traineeId: "a", text: "מתיחה בירך" }] },
      { title: "כוכבי אימון", attention: false, lines: [{ traineeId: "b", text: null }] },
    ]);
    expect(view.quiet).toContain("משמעת");
    expect(view.quiet).not.toContain("פציעות");
    expect(view.facilityOk).toBe(true);
  });

  it("keeps an older report's shared text beside its names", () => {
    const [section] = reportView(
      report({ has_worked_on_focus: true, worked_on_trainee_ids: ["a"], worked_on_details: "מסירות" }),
    ).sections;
    expect(section.lines).toEqual([
      { traineeId: "a", text: null },
      { traineeId: null, text: "מסירות" },
    ]);
  });

  it("says a facility reason written in both columns once", () => {
    const view = reportView(
      report({
        facility_left_clean: false,
        facility_cleaned_scheduled: false,
        facility_not_clean_reason: "אין מים",
        facility_not_cleaned_reason: "אין מים",
      }),
    );
    expect(view.sections[0].lines[0].text).toBe("המתקן לא נשאר נקי. אין מים");
  });
});

describe("reportLines", () => {
  it("lists what needs care, or says the shift was fine", () => {
    expect(reportLines(report({ has_injuries: true, has_worked_on_focus: true }))).toEqual([
      { text: "פציעה", tone: "attention" },
      { text: "עבודה ממוקדת", tone: "quiet" },
    ]);
    expect(reportLines(report())).toEqual([{ text: "תקין", tone: "quiet" }]);
  });
});

describe("reportTraineeIds", () => {
  it("collects every named trainee once", () => {
    const ids = reportTraineeIds([
      report({ praise_trainee_ids: ["a"], praise_per_trainee: { a: {}, b: {} }, training_star_ids: ["c", "a"] }),
    ]);
    expect(ids.sort()).toEqual(["a", "b", "c"]);
  });
});
