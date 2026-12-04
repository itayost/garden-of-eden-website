import { describe, expect, it } from "vitest";
import { arrangeBoard, boardSummary, compareTasks } from "../arrange";
import type { StaffTask } from "../types";

function task(id: string, over: Partial<StaffTask> = {}): StaffTask {
  return {
    id,
    source: id,
    section: "mine",
    tone: "soon",
    dueLabel: null,
    icon: "report",
    title: id,
    detail: null,
    href: "/admin",
    actionLabel: "פתח",
    items: [],
    rank: 0,
    ...over,
  };
}

describe("compareTasks", () => {
  it("puts late before today before soon, and older work first inside a tone", () => {
    const list = [
      task("soon"),
      task("today", { tone: "today" }),
      task("late-new", { tone: "late", rank: -1 }),
      task("late-old", { tone: "late", rank: -5 }),
    ];
    expect([...list].sort(compareTasks).map((t) => t.id)).toEqual(["late-old", "late-new", "today", "soon"]);
  });
});

describe("arrangeBoard", () => {
  const tasks = [
    task("report", { tone: "late" }),
    task("weekly", { tone: "today" }),
    task("calls", { tone: "soon" }),
    task("agreements", { section: "branch", tone: "late" }),
    task("birthdate", { section: "later", tone: "later" }),
    task("review", { section: "review", tone: "soon" }),
  ];

  it("lays a trainer's board out by time", () => {
    const sections = arrangeBoard(
      tasks.filter((t) => t.section === "mine" || t.section === "later"),
      "trainer",
      "",
    );
    expect(sections.map((s) => [s.title, s.tasks.map((t) => t.id)])).toEqual([
      ["להיום", ["report", "weekly"]],
      ["השבוע", ["calls"]],
      ["כשיש זמן", ["birthdate"]],
    ]);
  });

  it("lays a manager's board out by whose work it is", () => {
    const sections = arrangeBoard(tasks, "manager", "הסניף: קריית אתא");
    expect(sections.map((s) => s.title)).toEqual(["לבדיקתך", "שלך", "הסניף: קריית אתא", "כשיש זמן"]);
    expect(sections[1].tasks.map((t) => t.id)).toEqual(["report", "weekly", "calls"]);
  });

  it("leaves out empty sections", () => {
    expect(arrangeBoard([task("calls")], "manager", "הסניף").map((s) => s.key)).toEqual(["mine"]);
    expect(arrangeBoard([], "trainer", "")).toEqual([]);
  });

  it("moves a later-toned task to כשיש זמן whatever its section", () => {
    const sections = arrangeBoard([task("old-assessment", { section: "branch", tone: "later" })], "manager", "הסניף");
    expect(sections.map((s) => s.key)).toEqual(["later"]);
  });
});

describe("boardSummary", () => {
  it("counts open work, late and today, and leaves later work out", () => {
    expect(
      boardSummary([task("a", { tone: "late" }), task("b", { tone: "today" }), task("c"), task("d", { tone: "later" })]),
    ).toBe("3 משימות פתוחות. 2 להיום, מהן אחת באיחור.");
  });

  it("says when everything for today is late", () => {
    expect(boardSummary([task("a", { tone: "late" }), task("b")])).toBe("2 משימות פתוחות. אחת להיום, והיא באיחור.");
  });

  it("does not claim all is closed when a source failed", () => {
    expect(boardSummary([], true)).toBe("חלק מהמשימות לא נטענו.");
  });

  it("says so when nothing is open", () => {
    expect(boardSummary([task("d", { tone: "later" })])).toBe("אין משימות פתוחות. הכול סגור.");
  });

  it("reads one task in the singular", () => {
    expect(boardSummary([task("a")])).toBe("משימה אחת פתוחה.");
    expect(boardSummary([task("a", { tone: "today" })])).toBe("משימה אחת פתוחה. אחת להיום.");
  });
});
