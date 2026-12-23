import { describe, expect, it } from "vitest";
import {
  filterCount,
  filterRows,
  nextReportId,
  pickFilter,
  trainingsLabel,
  weekSummary,
  hasNewData,
  knownFilter,
  pickAudience,
  storyHref,
  pickTab,
  pickWeek,
  QUEUE_TABS,
  queueHref,
  tabCounts,
  tabOf,
  weekChoices,
  wordCount,
} from "../queue-view";

const EMPTY = { held: 0, pending: 0, approved: 0, sent: 0, missed_you: 0, absent: 0, proposals: 0 };

describe("tabOf", () => {
  it("puts a report in the tab of its status, sent and not sent together", () => {
    expect(tabOf("report", "held")).toBe("held");
    expect(tabOf("report", "pending")).toBe("pending");
    expect(tabOf("report", "approved")).toBe("approved");
    expect(tabOf("report", "sent")).toBe("sent");
    expect(tabOf("report", "not_sent")).toBe("sent");
  });

  it("gives התגעגענו and the absent list their own tabs whatever the status", () => {
    expect(tabOf("missed_you", "approved")).toBe("missed_you");
    expect(tabOf("missed_you", "held")).toBe("missed_you");
    expect(tabOf("missed_you", "sent")).toBe("missed_you");
    expect(tabOf("absent", "listed")).toBe("absent");
  });

  it("gives no tab to an unknown kind or status", () => {
    expect(tabOf("report", "listed")).toBeNull();
    expect(tabOf("other", "pending")).toBeNull();
  });

  it("never puts a report in the Goal proposals tab", () => {
    expect(tabOf("proposals", "proposed")).toBeNull();
    expect(tabOf("report", "proposals")).toBeNull();
    expect(tabOf("report", "proposed")).toBeNull();
  });
});

describe("the tabs", () => {
  it("run held first, then pending, approved, sent, missed you, absent and the Goal proposals last", () => {
    expect(QUEUE_TABS.map((t) => t.tab)).toEqual([
      "held",
      "pending",
      "approved",
      "sent",
      "missed_you",
      "absent",
      "proposals",
    ]);
    expect(QUEUE_TABS.map((t) => t.label)).toEqual([
      "מעוכבים",
      "ממתינים לאישור",
      "אושרו",
      "נשלחו",
      "התגעגענו",
      "לא הגיעו 3 שבועות",
      "הצעות יעד",
    ]);
  });

  it("count each tab", () => {
    expect(tabCounts(["held", "pending", "pending", "absent"])).toEqual({ ...EMPTY, held: 1, pending: 2, absent: 1 });
  });

  it("take the requested tab, else the first with rows, else held", () => {
    const counts = { ...EMPTY, approved: 2, sent: 4 };
    expect(pickTab("sent", counts)).toBe("sent");
    expect(pickTab("missed_you", counts)).toBe("missed_you");
    expect(pickTab(undefined, counts)).toBe("approved");
    expect(pickTab("nonsense", counts)).toBe("approved");
    expect(pickTab(undefined, EMPTY)).toBe("held");
  });

  it("take the Goal proposals tab when asked, or when only it has rows", () => {
    expect(pickTab("proposals", { ...EMPTY, pending: 3 })).toBe("proposals");
    expect(pickTab("proposals", EMPTY)).toBe("proposals");
    expect(pickTab(undefined, { ...EMPTY, proposals: 2 })).toBe("proposals");
  });
});

describe("hasNewData", () => {
  const written = "2026-11-20T01:10:00.000+00:00";

  it("is true for an entry after the text was written", () => {
    expect(hasNewData(written, ["2026-11-19T18:00:00+00:00", "2026-11-20T07:30:00.5+00:00"])).toBe(true);
  });

  it("compares instants, not strings", () => {
    expect(hasNewData(written, ["2026-11-20T03:11:00+02:00"])).toBe(true);
    expect(hasNewData(written, ["2026-11-20T03:09:00+02:00"])).toBe(false);
  });

  it("is false with nothing after, and for a text not written yet", () => {
    expect(hasNewData(written, ["2026-11-19T18:00:00+00:00"])).toBe(false);
    expect(hasNewData(written, [])).toBe(false);
    expect(hasNewData(null, ["2026-11-20T07:30:00+00:00"])).toBe(false);
  });
});

describe("wordCount", () => {
  it("counts words split by any whitespace", () => {
    expect(wordCount("  שלום   {שם},\nאיזה שבוע  ")).toBe(4);
    expect(wordCount("   ")).toBe(0);
  });
});

describe("weeks", () => {
  it("lists the stored weeks with the current one, newest first, once each", () => {
    expect(weekChoices(["2026-11-06", "2026-11-13"], "2026-11-13")).toEqual(["2026-11-13", "2026-11-06"]);
    expect(weekChoices(["2026-11-06"], "2026-11-13")).toEqual(["2026-11-13", "2026-11-06"]);
  });

  it("takes a requested Friday, else the current week", () => {
    expect(pickWeek("2026-11-06", "2026-11-13")).toBe("2026-11-06");
    expect(pickWeek("2026-11-07", "2026-11-13")).toBe("2026-11-13");
    expect(pickWeek("2026-02-30", "2026-11-13")).toBe("2026-11-13");
    expect(pickWeek(undefined, "2026-11-13")).toBe("2026-11-13");
  });
});

describe("queueHref", () => {
  it("keeps the week, the branch, the tab and the open report in the URL", () => {
    expect(queueHref({ week: "2026-11-13", branch: "b1", tab: "todo", report: "r1" })).toBe(
      "/admin/weekly-reports?week=2026-11-13&branch=b1&tab=todo&report=r1",
    );
    expect(queueHref({ week: "2026-11-13" })).toBe("/admin/weekly-reports?week=2026-11-13");
  });
});

describe("the filters", () => {
  const counts = { ...EMPTY, held: 2, pending: 14, approved: 9, missed_you: 3 };

  it("לטיפול counts the held and the pending together", () => {
    expect(filterCount("todo", counts)).toBe(16);
    expect(filterCount("approved", counts)).toBe(9);
  });

  it("an old held or pending link opens לטיפול", () => {
    expect(pickFilter("held", counts)).toBe("todo");
    expect(pickFilter("pending", counts)).toBe("todo");
    expect(pickFilter("missed_you", counts)).toBe("missed_you");
  });

  it("with no filter asked for, the first that has rows, else לטיפול", () => {
    expect(pickFilter(undefined, { ...EMPTY, approved: 4 })).toBe("approved");
    expect(pickFilter("nonsense", EMPTY)).toBe("todo");
  });

  it("לטיפול lists the held first, each group in its own order", () => {
    const rows = [
      { id: "a", tab: "pending" as const },
      { id: "b", tab: "held" as const },
      { id: "c", tab: "approved" as const },
      { id: "d", tab: "pending" as const },
      { id: "e", tab: "held" as const },
    ];
    expect(filterRows(rows, "todo").map((r) => r.id)).toEqual(["b", "e", "a", "d"]);
    expect(filterRows(rows, "approved").map((r) => r.id)).toEqual(["c"]);
  });
});

describe("nextReportId", () => {
  const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("is the row after the open one", () => {
    expect(nextReportId(rows, "a")).toBe("b");
  });

  it("is none after the last", () => {
    expect(nextReportId(rows, "c")).toBeNull();
  });

  it("is the first row when the open one is not in the list", () => {
    expect(nextReportId(rows, "z")).toBe("a");
    expect(nextReportId([], "z")).toBeNull();
  });
});

describe("the story preview's links", () => {
  it("names the reader, the player unless the parent is asked for", () => {
    expect(pickAudience("parent")).toBe("parent");
    expect(pickAudience("player")).toBe("player");
    expect(pickAudience(undefined)).toBe("player");
    expect(pickAudience("admin")).toBe("player");
  });

  it("keeps only a known filter", () => {
    expect(knownFilter("sent")).toBe("sent");
    expect(knownFilter("todo")).toBe("todo");
    expect(knownFilter("held")).toBeUndefined();
    expect(knownFilter(undefined)).toBeUndefined();
  });

  it("links the preview with the queue's branch and filter", () => {
    expect(storyHref("r1", "parent", { branch: "b1", tab: "approved" })).toBe(
      "/admin/weekly-reports/r1/story?for=parent&branch=b1&tab=approved",
    );
    expect(storyHref("r1", "player", {})).toBe("/admin/weekly-reports/r1/story?for=player");
  });
});

describe("weekSummary", () => {
  it("says how many reports there are and what waits for staff", () => {
    expect(weekSummary({ ...EMPTY, held: 2, pending: 7, approved: 21, sent: 38 })).toEqual({
      total: "68 דוחות",
      todo: "9 לטיפול, 2 מהם מעוכבים",
    });
    expect(weekSummary({ ...EMPTY, held: 1, pending: 2 }).todo).toBe("3 לטיפול, אחד מהם מעוכב");
    expect(weekSummary({ ...EMPTY, pending: 4 }).todo).toBe("4 לטיפול");
  });

  it("keeps one report and an all-held week in plain Hebrew", () => {
    expect(weekSummary({ ...EMPTY, held: 1 })).toEqual({ total: "דוח אחד", todo: "אחד לטיפול, והוא מעוכב" });
    expect(weekSummary({ ...EMPTY, held: 3, sent: 1 }).todo).toBe("3 לטיפול, כולם מעוכבים");
    expect(weekSummary({ ...EMPTY, pending: 1, sent: 1 }).todo).toBe("אחד לטיפול");
  });

  it("has nothing to do once every report was approved, and no total in an empty week", () => {
    expect(weekSummary({ ...EMPTY, sent: 5 })).toEqual({ total: "5 דוחות", todo: null });
    expect(weekSummary({ ...EMPTY, missed_you: 5, proposals: 2 })).toEqual({ total: null, todo: null });
  });
});

describe("trainingsLabel", () => {
  it("names the week's trainings and is silent for a sheet with no count", () => {
    expect(trainingsLabel(3)).toBe("3 אימונים");
    expect(trainingsLabel(1)).toBe("אימון אחד");
    expect(trainingsLabel(0)).toBeNull();
    expect(trainingsLabel(null)).toBeNull();
    expect(trainingsLabel("3")).toBeNull();
  });
});
