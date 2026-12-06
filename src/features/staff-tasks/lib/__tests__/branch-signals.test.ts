import { describe, expect, it } from "vitest";
import { branchSignalTasks, signalMatrix, type BranchSignal, type SignalEntry } from "../rules/branch-signals";

const TODAY = "2026-12-04";

function entry(id: string, date: string, label = id): SignalEntry {
  return { id, label, detail: null, href: `/admin/users/${id}`, date };
}

const signals: BranchSignal[] = [
  { key: "unsigned_agreements", branchId: "ka", entries: [entry("a", "2026-11-25"), entry("b", "2026-12-02")] },
  { key: "unsigned_agreements", branchId: "haifa", entries: [entry("c", "2026-12-03")] },
  { key: "missing_birthdate", branchId: "ka", entries: [entry("d", "2026-12-01")] },
  { key: "never_assessed", branchId: "ka", entries: [entry("e", "2026-11-20")] },
  { key: "never_assessed", branchId: "haifa", entries: [entry("e", "2026-11-20"), entry("f", "2026-11-22")] },
  { key: "slots_without_trainer", branchId: "ka", entries: [entry("s1", "2026-12-05"), entry("s2", "2026-12-08")] },
];

describe("branchSignalTasks", () => {
  it("makes one task per signal with entries in the managed branches, in the key order", () => {
    const tasks = branchSignalTasks(signals, ["ka"], TODAY);
    expect(tasks.map((t) => t.source)).toEqual([
      "unsigned_agreements",
      "never_assessed",
      "slots_without_trainer",
      "missing_birthdate",
    ]);
  });

  it("counts a person in two managed branches once", () => {
    const [task] = branchSignalTasks(signals, ["ka", "haifa"], TODAY).filter((t) => t.source === "never_assessed");
    expect(task.items.map((i) => i.id)).toEqual(["e", "f"]);
    expect(task.title).toBe("2 שחקנים מתאמנים בלי מבדק");
  });

  it("is late once the oldest agreement waits a week, and names the age", () => {
    const [task] = branchSignalTasks(signals, ["ka"], TODAY);
    expect(task.tone).toBe("late");
    expect(task.dueLabel).toBe("ממתין 9 ימים");
    expect(task.items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(task.href).toBe("/admin/orders");
    expect(task.actionLabel).toBe("לרשימה");
  });

  it("links straight to the one entry when there is one", () => {
    const [task] = branchSignalTasks(signals, ["haifa"], TODAY);
    expect(task.title).toBe("הורה אחד עוד לא חתם על ההסכם");
    expect(task.href).toBe("/admin/users/c");
    expect(task.items).toEqual([]);
    expect(task.detail?.startsWith("c. מכירות של הצוות.")).toBe(true);
    const [named] = branchSignalTasks(
      [{ key: "missing_birthdate", branchId: "ka", entries: [entry("g", "2026-12-01", "גיל פ.")] }],
      ["ka"],
      TODAY,
    );
    expect(named.detail?.startsWith("גיל פ. בלי")).toBe(true);
    expect(task.tone).toBe("soon");
  });

  it("reads a Slot with no trainer by how soon it is", () => {
    const [task] = branchSignalTasks(signals, ["ka"], TODAY).filter((t) => t.source === "slots_without_trainer");
    expect(task.tone).toBe("today");
    expect(task.dueLabel).toBe("מחר");
  });

  it("gives nothing for a branch with no signals", () => {
    expect(branchSignalTasks(signals, ["other"], TODAY)).toEqual([]);
  });
});

describe("signalMatrix", () => {
  it("counts entries per branch in the order given, skipping empty rows", () => {
    const rows = signalMatrix(signals, ["haifa", "ka"]);
    expect(rows.map((r) => [r.key, r.counts])).toEqual([
      ["unsigned_agreements", [1, 2]],
      ["never_assessed", [2, 1]],
      ["slots_without_trainer", [0, 2]],
      ["missing_birthdate", [0, 1]],
    ]);
  });
});
