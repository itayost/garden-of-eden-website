import { describe, expect, test } from "vitest";
import { listFilterCounts, surveyTiming, type SurveyTimingInput } from "../list-view";

const TODAY = "2026-12-23";
const survey = (over: Partial<SurveyTimingInput>): SurveyTimingInput => ({
  state: "open",
  opensOn: "2026-12-10",
  closesOn: "2027-01-02",
  closedOn: null,
  ...over,
});

describe("surveyTiming", () => {
  test("an open Survey says when it closes, in colour only on its last two days", () => {
    expect(surveyTiming(survey({}), TODAY)).toEqual({ text: "נסגר ב-2.1", tone: "plain" });
    expect(surveyTiming(survey({ closesOn: "2026-12-25" }), TODAY)).toEqual({ text: "נסגר ב-25.12", tone: "plain" });
    expect(surveyTiming(survey({ closesOn: "2026-12-24" }), TODAY)).toEqual({ text: "נסגר מחר", tone: "soon" });
    expect(surveyTiming(survey({ closesOn: TODAY }), TODAY)).toEqual({ text: "נסגר היום", tone: "soon" });
    expect(surveyTiming(survey({ closesOn: null }), TODAY).text).toBe("פתוח, בלי תאריך סגירה");
  });

  test("a draft and a Survey still to open", () => {
    expect(surveyTiming(survey({ state: "draft" }), TODAY).text).toBe("טיוטה, עוד לא נשלח");
    expect(surveyTiming(survey({ state: "scheduled", opensOn: "2027-01-01" }), TODAY).text).toBe("ייפתח ב-1.1");
  });

  test("an ended Survey names the day it ended: the day it was closed early, else its close date", () => {
    expect(surveyTiming(survey({ state: "ended", closesOn: "2026-11-30" }), TODAY)).toEqual({ text: "הסתיים ב-30.11", tone: "past" });
    expect(surveyTiming(survey({ state: "ended", closesOn: "2027-01-02", closedOn: "2026-12-20" }), TODAY).text).toBe("הסתיים ב-20.12");
    expect(surveyTiming(survey({ state: "ended", closesOn: null }), TODAY).text).toBe("הסתיים");
  });
});

test("the filters count every Survey they show, a scheduled one among the open", () => {
  expect(listFilterCounts(["open", "scheduled", "draft", "ended", "ended"])).toEqual({ all: 5, open: 2, draft: 1, ended: 2 });
  expect(listFilterCounts([])).toEqual({ all: 0, open: 0, draft: 0, ended: 0 });
});
