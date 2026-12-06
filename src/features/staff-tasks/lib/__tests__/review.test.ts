import { describe, expect, it } from "vitest";
import { changeRequestsTask, chargingOrdersTask, doneTasksTask } from "../rules/review";

const TODAY = "2026-12-04";

describe("doneTasksTask", () => {
  it("lists closed tasks oldest first and counts notes", () => {
    const [task] = doneTasksTask(
      [
        { id: "b", title: "ב", completed_at: "2026-12-04T08:00:00Z", completed_by_name: "מאיה", completion_note: "" },
        { id: "a", title: "א", completed_at: "2026-12-03T08:00:00Z", completed_by_name: "יואב", completion_note: "בוצע" },
      ],
      TODAY,
    );
    expect(task.title).toBe("2 משימות שנסגרו מחכות לבדיקה");
    expect(task.dueLabel).toBe("מאתמול");
    expect(task.detail).toBe("אחת עם הערה.");
    expect(task.items.map((i) => i.id)).toEqual(["a", "b"]);
  });
});

describe("changeRequestsTask", () => {
  it("names the trainer and the hours asked for", () => {
    const [task] = changeRequestsTask(
      [
        {
          id: "r",
          trainer_name: "אורי",
          created_at: "2026-12-02T09:00:00Z",
          requested_start_time: "2026-12-02T14:00:00Z",
          requested_end_time: "2026-12-02T19:10:00Z",
        },
      ],
      TODAY,
    );
    expect([task.title, task.dueLabel, task.tone]).toEqual(["בקשת תיקון שעות מאורי", "ממתין 2 ימים", "soon"]);
    expect(task.detail).toBe("יום רביעי 2.12, 16:00 עד 21:10");
  });
});

describe("chargingOrdersTask", () => {
  it("is late and says how long it is stuck", () => {
    const [task] = chargingOrdersTask(
      [{ id: "o", child_name: "חדד", updated_at: "2026-12-04T07:00:00Z" }],
      new Date("2026-12-04T10:30:00Z"),
    );
    expect([task.tone, task.dueLabel, task.title]).toEqual(["late", "כבר 3 שעות", "תשלום בכרטיס תקוע בבדיקה: חדד"]);
  });
});
