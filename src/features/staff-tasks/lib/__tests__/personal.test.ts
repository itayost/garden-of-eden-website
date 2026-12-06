import { describe, expect, it } from "vitest";
import {
  assignedTasks,
  autoEndedTask,
  dayName,
  israelClock,
  retentionCallsTask,
  shiftReportTask,
  undocumentedCallsTask,
  weeklyReportsTask,
} from "../rules/personal";

const TODAY = "2026-12-04";

describe("dayName and israelClock", () => {
  it("names today, yesterday and older days", () => {
    expect(dayName("2026-12-04", TODAY)).toBe("היום");
    expect(dayName("2026-12-03", TODAY)).toBe("אתמול");
    expect(dayName("2026-12-01", TODAY)).toBe("יום שלישי 1.12");
  });

  it("reads the clock in Israel time", () => {
    expect(israelClock("2026-12-03T17:05:00Z")).toBe("19:05");
  });
});

describe("shiftReportTask", () => {
  const day = (date: string) => ({
    trainerId: "me",
    date,
    firstStart: `${date}T14:00:00Z`,
    lastEnd: `${date}T19:30:00Z`,
  });

  it("is late with a line per day when past days are missing", () => {
    const [task] = shiftReportTask([day("2026-12-01"), day("2026-12-03")], TODAY);
    expect(task.tone).toBe("late");
    expect(task.title).toBe("2 דוחות סוף משמרת שלא הוגשו");
    expect(task.href).toBe("/admin/end-of-shift?date=2026-12-01");
    expect(task.items.map((i) => [i.label, i.detail])).toEqual([
      ["יום שלישי 1.12", "16:00 עד 21:30"],
      ["אתמול", "16:00 עד 21:30"],
    ]);
  });

  it("is for today when only today's ended shift waits", () => {
    const [task] = shiftReportTask([day(TODAY)], TODAY);
    expect(task.tone).toBe("today");
    expect(task.title).toBe("דוח סוף משמרת של היום");
    expect(task.items).toEqual([]);
  });

  it("gives nothing with nothing missing", () => {
    expect(shiftReportTask([], TODAY)).toEqual([]);
  });
});

describe("autoEndedTask", () => {
  it("names the day and the hours recorded", () => {
    const [task] = autoEndedTask(
      [
        {
          id: "s",
          trainer_id: "me",
          trainer_name: "me",
          start_time: "2026-12-02T13:20:00Z",
          end_time: "2026-12-02T21:59:00Z",
          auto_ended: true,
        },
      ],
      TODAY,
    );
    expect(task.title).toBe("משמרת שנסגרה לבד: יום רביעי 2.12");
    expect(task.detail).toBe("לא יצאת מהמשמרת והמערכת סגרה אותה. נסגרה ב-23:59, נרשמו 8:39 שעות.");
  });
});

describe("assignedTasks", () => {
  const row = (id: string, due: string) => ({ id, title: id, due_date: due, created_by_name: "עדן" });

  it("tones each task by its due day", () => {
    const tasks = assignedTasks([row("late", "2026-12-03"), row("today", TODAY), row("soon", "2026-12-07")], TODAY);
    expect(tasks.map((t) => [t.tone, t.dueLabel])).toEqual([
      ["late", "באיחור מאתמול"],
      ["today", "היום"],
      ["soon", "יום שני 7.12"],
    ]);
    expect(tasks[0].detail).toBe("משימה מעדן");
  });

  it("names an older due day by its date", () => {
    expect(assignedTasks([row("x", "2026-11-30")], TODAY)[0].dueLabel).toBe("באיחור מ-30.11");
  });
});

describe("weeklyReportsTask", () => {
  const WEEK = "2026-11-27";
  const report = (id: string, traineeName: string, held = false, kind: "report" | "missed_you" = "report") => ({
    id,
    traineeName,
    held,
    kind,
  });

  it("opens the one waiting report straight away", () => {
    const [task] = weeklyReportsTask({ week: WEEK, reports: [report("r1", "נועם")], sendLabel: "דוח שמאשרים נשלח מיד" });
    expect(task.title).toBe("הדוח השבועי של נועם מחכה לאישור");
    expect(task.href).toBe("/admin/weekly-reports?week=2026-11-27&tab=todo&report=r1");
    expect(task.actionLabel).toBe("לדוח");
    expect(task.detail).toBe("דוח שמאשרים נשלח מיד.");
    expect(task.items).toEqual([]);
  });

  it("lists each player's report, the first one on the button", () => {
    const [task] = weeklyReportsTask({
      week: WEEK,
      reports: [report("r1", "נועם", true), report("r2", "שירה"), report("m1", "רון", true, "missed_you")],
      sendLabel: "",
    });
    expect(task.title).toBe("3 דוחות שבועיים מחכים לאישור");
    expect(task.href).toBe("/admin/weekly-reports?week=2026-11-27&tab=todo&report=r1");
    expect(task.items.map((i) => [i.label, i.detail, i.href])).toEqual([
      ["נועם", "מעוכב, צריך עין", "/admin/weekly-reports?week=2026-11-27&tab=todo&report=r1"],
      ["שירה", null, "/admin/weekly-reports?week=2026-11-27&tab=todo&report=r2"],
      ["רון", "מעוכב, צריך עין", "/admin/weekly-reports?week=2026-11-27&tab=missed_you&report=m1"],
    ]);
  });

  it("gives nothing when nothing waits", () => {
    expect(weeklyReportsTask({ week: WEEK, reports: [], sendLabel: "" })).toEqual([]);
  });
});

describe("retentionCallsTask", () => {
  it("names the one trainee, and lists several", () => {
    expect(retentionCallsTask([{ id: "1", traineeName: "נועם", reportMonth: "2026-12-01" }])[0].title).toBe(
      "שיחת שימור עם נועם",
    );
    const [many] = retentionCallsTask([
      { id: "1", traineeName: "נועם", reportMonth: "2026-12-01" },
      { id: "2", traineeName: "שירה", reportMonth: "2026-12-01" },
    ]);
    expect(many.title).toBe("2 שיחות שימור שהוקצו לך");
    expect(many.items.map((i) => i.label)).toEqual(["נועם", "שירה"]);
  });
});

describe("undocumentedCallsTask", () => {
  it("links each call to the page it is documented on", () => {
    const [task] = undocumentedCallsTask(
      [
        { id: "a", contactName: "רון", startedAt: "2026-12-03T10:00:00Z", kind: "lead" },
        { id: "b", contactName: "משפחת כהן", startedAt: "2026-12-04T08:00:00Z", kind: "retention" },
      ],
      TODAY,
    );
    expect(task.title).toBe("לתעד 2 שיחות שעשית");
    expect(task.href).toBe("/admin/leads");
    expect(task.items.map((i) => [i.href, i.detail])).toEqual([
      ["/admin/leads", "אתמול 12:00"],
      ["/admin/retention", "היום 10:00"],
    ]);
  });
});
