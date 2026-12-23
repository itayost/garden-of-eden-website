import { describe, expect, test } from "vitest";
import {
  answerGroups,
  answeredLine,
  averageText,
  branchYearText,
  clampPage,
  daysLeftText,
  deleteDescription,
  displayName,
  distributionRows,
  israelClock,
  israelDayMonth,
  lastPage,
  pageSlice,
  percentOf,
  reachSentence,
  runDatesText,
  segmentCounts,
  sentAtText,
  yearOptions,
} from "../results-view";
import { build, questions } from "./fixtures";

describe("displayName", () => {
  test("the name as it is, or a stand-in for a profile with no name", () => {
    expect(displayName("יונתן לוי")).toBe("יונתן לוי");
    expect(displayName("")).toBe("חניך ללא שם");
    expect(displayName("  ")).toBe("חניך ללא שם");
  });
});

describe("Israel time of a moment", () => {
  test("clock and day in Israel time, not UTC", () => {
    expect(israelClock("2026-10-28T15:42:00.000Z")).toBe("17:42");
    expect(israelDayMonth("2026-10-28T15:42:00.000Z")).toBe("28.10");
  });

  test("late evening UTC is already the next Israel day, midnight reads 00", () => {
    expect(israelClock("2026-10-28T22:30:00Z")).toBe("00:30");
    expect(israelDayMonth("2026-10-28T22:30:00Z")).toBe("29.10");
  });

  test("the sent column reads day, then time", () => {
    expect(sentAtText("2026-10-28T15:42:00Z")).toBe("28.10 · 17:42");
    expect(sentAtText("2026-11-05T06:11:00Z")).toBe("5.11 · 08:11");
  });
});

describe("segmentCounts", () => {
  test("answered, saw and did not answer, never saw", () => {
    expect(segmentCounts({ audience: 310, seen: 96, answered: 78, ratePct: 81 })).toEqual({
      answered: 78,
      seen: 18,
      unseen: 214,
    });
  });
});

describe("paging", () => {
  test("a page holds 20 and there is always at least one page", () => {
    expect(lastPage(0)).toBe(1);
    expect(lastPage(20)).toBe(1);
    expect(lastPage(21)).toBe(2);
    expect(lastPage(78)).toBe(4);
  });

  test("a page past the end falls back to the last one", () => {
    expect(clampPage(9, 78)).toBe(4);
    expect(clampPage(2, 78)).toBe(2);
    expect(clampPage(5, 0)).toBe(1);
  });

  test("pageSlice takes the rows of one page, clamped", () => {
    const items = Array.from({ length: 45 }, (_, i) => i);
    expect(pageSlice(items, 1)).toEqual(items.slice(0, 20));
    expect(pageSlice(items, 3)).toEqual(items.slice(40, 45));
    expect(pageSlice(items, 99)).toEqual(items.slice(40, 45));
    expect(pageSlice([], 1)).toEqual([]);
  });
});

describe("percentOf", () => {
  test("a share of the whole, unrounded, 0 for an empty whole", () => {
    expect(percentOf(1, 4)).toBe(25);
    expect(percentOf(1, 3)).toBeCloseTo(33.33, 1);
    expect(percentOf(0, 0)).toBe(0);
  });
});

describe("dates under the title", () => {
  test("days left count to the close day, which is still open", () => {
    const closing = { opensOn: "2026-10-22", closesOn: "2026-11-05", closedAt: null };
    expect(runDatesText(closing, "open", "2026-10-29")).toBe("22.10 עד 5.11 · נשארו 7 ימים");
    expect(runDatesText(closing, "open", "2026-11-04")).toBe("22.10 עד 5.11 · נשאר יום אחד");
    expect(runDatesText(closing, "open", "2026-11-05")).toBe("22.10 עד 5.11 · נסגר היום");
  });

  test("days left wording", () => {
    expect(daysLeftText(7)).toBe("נשארו 7 ימים");
    expect(daysLeftText(2)).toBe("נשארו 2 ימים");
    expect(daysLeftText(1)).toBe("נשאר יום אחד");
    expect(daysLeftText(0)).toBe("נסגר היום");
  });

  const dates = { opensOn: "2026-10-22", closesOn: "2026-11-05", closedAt: null };

  test("an open Survey with a close date shows both ends and the days left", () => {
    expect(runDatesText(dates, "open", "2026-10-29")).toBe("22.10 עד 5.11 · נשארו 7 ימים");
  });

  test("an ended Survey shows both ends and no days left", () => {
    expect(runDatesText(dates, "ended", "2026-11-09")).toBe("22.10 עד 5.11");
  });

  test("a Survey closed early ends on the day it was closed", () => {
    const closed = { ...dates, closedAt: "2026-10-30T09:00:00Z" };
    expect(runDatesText(closed, "ended", "2026-11-09")).toBe("22.10 עד 30.10");
  });

  test("without a close date it only says when it opened", () => {
    const open = { opensOn: "2026-10-22", closesOn: null, closedAt: null };
    expect(runDatesText(open, "open", "2026-10-29")).toBe("נפתח 22.10");
  });

  test("a scheduled Survey has not opened yet", () => {
    const later = { opensOn: "2026-11-02", closesOn: null, closedAt: null };
    expect(runDatesText(later, "scheduled", "2026-10-29")).toBe("ייפתח 2.11");
  });
});

describe("branchYearText", () => {
  test("branches then the year, joined with a dot", () => {
    expect(branchYearText(["חיפה"], 2014)).toBe("חיפה · 2014");
    expect(branchYearText(["חיפה", "קריית אתא"], 2014)).toBe("חיפה, קריית אתא · 2014");
  });

  test("a missing part is left out", () => {
    expect(branchYearText([], 2014)).toBe("2014");
    expect(branchYearText(["חיפה"], null)).toBe("חיפה");
    expect(branchYearText([], null)).toBe("");
  });
});

describe("yearOptions", () => {
  test("newest first", () => {
    expect(yearOptions([2013, 2015, 2014], null)).toEqual([2015, 2014, 2013]);
  });

  test("the chosen year stays offered even when nobody has it", () => {
    expect(yearOptions([2015, 2013], 2014)).toEqual([2015, 2014, 2013]);
    expect(yearOptions([2015, 2014], 2014)).toEqual([2015, 2014]);
  });
});

const byKind = (questionId: string) => {
  const question = questions.find((q) => q.id === questionId)!;
  const report = build();
  return { question, summary: report.questions.find((q) => q.questionId === questionId)!, rows: report.allRows };
};

describe("distributionRows", () => {
  test("a rating runs from 5 down, with the end labels on 5 and 1", () => {
    const { question, summary } = byKind("q1");
    // Ratings 5, 4 and 2.
    expect(distributionRows(question, summary).map(({ label, count, pct }) => [label, count, pct])).toEqual([
      ["5, מאוד", 1, 33],
      ["4", 1, 33],
      ["3", 0, 0],
      ["2", 1, 33],
      ["1, בכלל לא", 0, 0],
    ]);
  });

  test("a scale with no labels shows the numbers alone", () => {
    const { question, summary } = byKind("q1");
    const bare = { ...question, lowLabel: null, highLabel: " " };
    expect(distributionRows(bare, summary).map((row) => row.label)).toEqual(["5", "4", "3", "2", "1"]);
  });

  test("options stay in the order they were asked, and free text has no distribution", () => {
    const choice = byKind("q2");
    expect(distributionRows(choice.question, choice.summary).map(({ label, count }) => [label, count])).toEqual([
      ["פעם אחת", 1],
      ["פעמיים", 2],
    ]);
    const text = byKind("q4");
    expect(distributionRows(text.question, text.summary)).toEqual([]);
  });
});

describe("answerGroups", () => {
  const names = (questionId: string) => {
    const { question, summary, rows } = byKind(questionId);
    return answerGroups(question, summary, rows).map((group) => [group.label, group.people.map((p) => p.fullName)]);
  };

  test("who gave each rating, leaving out a rating nobody gave", () => {
    expect(names("q1")).toEqual([
      ["5, מאוד", ["יונתן לוי"]],
      ["4", ["אורי בן דוד"]],
      ["2", ["דניאל אוחיון"]],
    ]);
  });

  test("a Trainee who picked several options is under each, and names run in order", () => {
    expect(names("q3")).toEqual([
      ["תרגילי כדור", ["אורי בן דוד", "יונתן לוי"]],
      ["משחקונים", ["דניאל אוחיון", "יונתן לוי"]],
    ]);
  });

  test("free text has no groups", () => {
    expect(names("q4")).toEqual([]);
  });
});

describe("averageText", () => {
  test("one decimal, and a dash when nobody rated", () => {
    expect(averageText(4.2)).toBe("4.2");
    expect(averageText(4)).toBe("4.0");
    expect(averageText(null)).toBe("–");
  });
});

describe("answeredLine", () => {
  test("how many answered, and a rating's average", () => {
    expect(answeredLine(byKind("q1").summary)).toBe("ענו 3 · ממוצע 3.7");
    expect(answeredLine(byKind("q2").summary)).toBe("ענו 3");
    expect(answeredLine({ questionId: "q", answered: 0, kind: "rating", average: null, counts: [0, 0, 0, 0, 0] })).toBe("ענו 0");
  });
});

describe("reachSentence", () => {
  const totals = (audience: number, seen: number) => ({ audience, seen, answered: 0, ratePct: 0 });
  test("how many saw the Survey and how many are still to see it", () => {
    expect(reachSentence(totals(92, 58))).toBe("מתוך 58 שראו. עוד 34 לא ראו את הסקר");
    expect(reachSentence(totals(59, 58))).toBe("מתוך 58 שראו. עוד אחד לא ראה את הסקר");
    expect(reachSentence(totals(58, 58))).toBe("מתוך 58 שראו. כולם ראו את הסקר");
  });
});

describe("deleteDescription", () => {
  test("says how many Responses go with the Survey", () => {
    expect(deleteDescription(78)).toBe(
      "הסקר, השאלות שלו ו-78 התשובות שנשלחו אליו יימחקו, ואי אפשר לשחזר אותם.",
    );
    expect(deleteDescription(1)).toBe(
      "הסקר, השאלות שלו והתשובה היחידה שנשלחה אליו יימחקו, ואי אפשר לשחזר אותם.",
    );
    expect(deleteDescription(0)).toBe("הסקר והשאלות שלו יימחקו, ואי אפשר לשחזר אותם.");
  });
});
