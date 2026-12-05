import { describe, expect, it } from "vitest";
import {
  firstAssessmentTask,
  missingBirthdateEntries,
  neverAssessedEntries,
  trainedTrainees,
  unbuiltSessionsTask,
  unlinkedNameEntries,
  unstaffedSlotEntries,
  type RosterRow,
  type SlotRow,
} from "../rules/training";

const TODAY = "2026-12-04";

function slot(id: string, date: string, trainers: string[] = ["coach"], over: Partial<SlotRow> = {}): SlotRow {
  return {
    id,
    branch_id: "ka",
    schedule_date: date,
    start_time: "18:00:00",
    called_off_at: null,
    trainerIds: trainers,
    trainerCount: trainers.length,
    ...over,
  };
}

function row(id: string, slotId: string, trainee: string | null, name = trainee ?? "", over: Partial<RosterRow> = {}): RosterRow {
  return { id, slot_id: slotId, trainee_id: trainee, trainee_name: name, cancelled_at: null, removed_at: null, ...over };
}

const slots = [
  slot("old", "2026-11-01"),
  slot("a", "2026-11-20", ["coach"]),
  slot("b", "2026-12-02", ["other"], { branch_id: "haifa" }),
  slot("off", "2026-12-03", ["coach"], { called_off_at: "2026-12-03T10:00:00Z" }),
  slot("today", TODAY, ["coach"]),
  slot("tomorrow", "2026-12-05", ["coach"], { start_time: "10:30:00" }),
  slot("empty", "2026-12-06", []),
  slot("far", "2026-12-12", []),
];

const roster = [
  row("1", "old", "dan"),
  row("2", "a", "dan"),
  row("3", "b", "dan"),
  row("4", "a", "maya"),
  row("5", "off", "noa"),
  row("6", "a", "gil", "gil", { cancelled_at: "2026-11-19T10:00:00Z" }),
  row("7", "a", null, "יוסי"),
  row("8", "b", null, "יוסי"),
  row("9", "today", "dan"),
  row("10", "today", "maya"),
  row("11", "tomorrow", "maya"),
  row("12", "today", null, "אורח"),
];

describe("trainedTrainees", () => {
  it("collects who came in the window, by branch and coach; a Called off or cancelled row does not count", () => {
    const trained = trainedTrainees(slots, roster, TODAY, "20:00");
    const dan = trained.find((t) => t.traineeId === "dan")!;
    expect(dan.branchIds).toEqual(["haifa", "ka"]);
    expect([dan.firstDate, dan.lastDate]).toEqual(["2026-11-20", TODAY]);
    expect(Object.fromEntries(dan.coachedBy)).toEqual({ coach: TODAY, other: "2026-12-02" });
    expect(trained.map((t) => t.traineeId).sort()).toEqual(["dan", "maya"]);
  });

  it("does not count a Slot today that has not started yet", () => {
    const dan = trainedTrainees(slots, roster, TODAY, "08:00").find((t) => t.traineeId === "dan")!;
    expect(dan.coachedBy.get("coach")).not.toBe(TODAY);
  });
});

describe("neverAssessedEntries", () => {
  it("lists the unassessed trainee in each branch they trained in", () => {
    const entries = neverAssessedEntries(trainedTrainees(slots, roster, TODAY, "20:00"), new Set(["maya"]));
    expect([...entries.keys()].sort()).toEqual(["haifa", "ka"]);
    expect(entries.get("ka")!.map((e) => [e.id, e.href, e.date])).toEqual([
      ["dan", "/admin/assessments/dan", "2026-11-20"],
    ]);
  });
});

describe("missingBirthdateEntries", () => {
  it("lists trainees with no birthdate in each branch they trained in", () => {
    const entries = missingBirthdateEntries(trainedTrainees(slots, roster, TODAY, "20:00"), new Set(["dan"]));
    expect([...entries.keys()]).toEqual(["ka"]);
    expect(entries.get("ka")!.map((e) => [e.id, e.href])).toEqual([["maya", "/admin/users/maya"]]);
  });
});

describe("firstAssessmentTask", () => {
  const trained = trainedTrainees(slots, roster, TODAY, "20:00");
  const opened = new Map([
    ["dan", "2026-11-15"],
    ["maya", "2025-01-01"],
  ]);

  it("asks the coach about a new, unassessed trainee they coached lately", () => {
    const [task] = firstAssessmentTask(trained, new Set(), opened, "coach", TODAY);
    expect(task.title).toBe("מבדק ראשון לdan");
    expect(task.href).toBe("/admin/assessments/dan");
  });

  it("leaves out an old account, an assessed trainee and another coach's trainee", () => {
    expect(firstAssessmentTask(trained, new Set(["dan"]), opened, "coach", TODAY)).toEqual([]);
    expect(firstAssessmentTask(trained, new Set(), opened, "stranger", TODAY)).toEqual([]);
  });
});

describe("unlinkedNameEntries", () => {
  it("lists each typed name once per branch in the last two weeks, linked to its Slot", () => {
    const entries = unlinkedNameEntries(slots, roster, TODAY);
    // יוסי's קריית אתא row is on 20.11, outside the window.
    expect(entries.get("ka")!.map((e) => [e.label, e.href])).toEqual([["אורח", `/admin/calendar?date=${TODAY}&branch=ka`]]);
    expect(entries.get("haifa")!.map((e) => e.label)).toEqual(["יוסי"]);
  });

  it("counts repeats in the window", () => {
    const extra = [row("13", "today", null, "יוסי"), row("14", "today", null, " יוסי ")];
    const twice = unlinkedNameEntries(slots, [...roster, ...extra], TODAY);
    expect(twice.get("ka")!.find((e) => e.label === "יוסי")!.detail).toBe("2 פעמים, האחרון יום שישי 4.12, 18:00");
  });
});

describe("unstaffedSlotEntries", () => {
  it("lists Slots in the coming week with no trainer", () => {
    expect(unstaffedSlotEntries(slots, TODAY, "08:00").get("ka")!.map((e) => e.id)).toEqual(["empty"]);
  });

  it("counts a trainer typed by name, and skips a Slot that already started today", () => {
    const extra = [
      slot("named", "2026-12-07", [], { trainerCount: 1 }),
      slot("started", TODAY, [], { start_time: "07:30:00" }),
      slot("later-today", TODAY, [], { start_time: "19:00:00" }),
    ];
    const ids = unstaffedSlotEntries([...slots, ...extra], TODAY, "08:00").get("ka")!.map((e) => e.id);
    expect(ids).toEqual(["empty", "later-today"]);
  });
});

describe("unbuiltSessionsTask", () => {
  it("counts the coach's linked trainees today and tomorrow with no session, in branches that build", () => {
    const sessions = [{ slot_id: "today", trainee_id: "dan" }];
    const [task] = unbuiltSessionsTask(slots, roster, sessions, new Set(["ka"]), "coach", TODAY, "08:00");
    expect(task.title).toBe("לבנות אימון ל-2 שחקנים ב-2 אימונים");
    expect(task.tone).toBe("today");
    expect(task.items.map((i) => [i.label, i.detail])).toEqual([
      ["אימון היום 18:00", "שחקן אחד בלי אימון"],
      ["אימון מחר 10:30", "שחקן אחד בלי אימון"],
    ]);
  });

  it("leaves out a Slot today that has already started", () => {
    const [task] = unbuiltSessionsTask(slots, roster, [], new Set(["ka"]), "coach", TODAY, "18:30");
    expect(task.title).toBe("לבנות אימון ל-שחקן אחד באימון מחר 10:30");
  });

  it("stays quiet in a branch that does not build sessions", () => {
    expect(unbuiltSessionsTask(slots, roster, [], new Set(["haifa"]), "coach", TODAY, "08:00")).toEqual([]);
  });
});
