import { addDays, daysBetween, shortDate } from "@/lib/utils/iso-date";
import { hebrewWeekday } from "@/lib/utils/date";
import { getIsraelTime, israelDateStr } from "@/lib/utils/israel-time";
import type { StaffTask, TaskItem, TaskTone } from "../types";
import type { MissingReportDay, ShiftRow } from "./shift-reports";

/**
 * The tasks that belong to one staff member: built from rows the loaders
 * read, so every rule here is pure and pinned by tests.
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** "18:05" in Israel time. */
export function israelClock(iso: string): string {
  const { hour, minute } = getIsraelTime(new Date(iso));
  return `${pad(hour % 24)}:${pad(minute)}`;
}

/** "יום חמישי 3.12", or "היום" / "אתמול". */
export function dayName(date: string, today: string): string {
  if (date === today) return "היום";
  if (date === addDays(today, -1)) return "אתמול";
  return `${hebrewWeekday(date)} ${shortDate(date)}`;
}

const reportHref = (date: string) => `/admin/end-of-shift?date=${date}`;

export function shiftReportTask(days: readonly MissingReportDay[], today: string): StaffTask[] {
  if (days.length === 0) return [];
  const first = days[0];
  const late = days.some((d) => d.date < today);
  const items: TaskItem[] = days.map((d) => ({
    id: d.date,
    label: dayName(d.date, today),
    detail: `${israelClock(d.firstStart)} עד ${israelClock(d.lastEnd)}`,
    href: reportHref(d.date),
    actionLabel: "מלא",
  }));
  return [
    {
      id: "mine:shift_reports",
      source: "shift_reports",
      section: "mine",
      tone: late ? "late" : "today",
      dueLabel: late ? "באיחור" : "היום",
      icon: "report",
      title:
        days.length === 1
          ? `דוח סוף משמרת של ${dayName(first.date, today)}`
          : `${days.length} דוחות סוף משמרת שלא הוגשו`,
      detail:
        days.length === 1
          ? `משמרת ${items[0].detail}. הדוח נכנס לדוח השבועי של השחקנים.`
          : "הדוחות נכנסים לדוח השבועי להורים. בלעדיהם השחקנים מקבלים דוח ריק יותר.",
      href: reportHref(first.date),
      actionLabel: days.length === 1 ? "מלא דוח" : "מלא את הראשון",
      items: days.length === 1 ? [] : items,
      rank: -daysBetween(first.date, today),
    },
  ];
}

const hoursLabel = (startIso: string, endIso: string) => {
  const minutes = Math.max(0, Math.round((Date.parse(endIso) - Date.parse(startIso)) / 60000));
  return `${Math.floor(minutes / 60)}:${pad(minutes % 60)}`;
};

/** Shifts the system closed by itself: the trainer checks the hours, and asks for a fix when they are wrong. */
export function autoEndedTask(shifts: readonly ShiftRow[], today: string): StaffTask[] {
  if (shifts.length === 0) return [];
  const describe = (s: ShiftRow) => {
    const end = s.end_time as string;
    return `נסגרה ב-${israelClock(end)}, נרשמו ${hoursLabel(s.start_time, end)} שעות`;
  };
  const oldest = shifts[shifts.length - 1];
  const date = (s: ShiftRow) => israelDateStr(s.start_time);
  return [
    {
      id: "mine:auto_ended",
      source: "auto_ended",
      section: "mine",
      tone: "soon",
      dueLabel: "לבדוק שעות",
      icon: "clock",
      title:
        shifts.length === 1
          ? `משמרת שנסגרה לבד: ${dayName(date(shifts[0]), today)}`
          : `${shifts.length} משמרות שנסגרו לבד`,
      detail:
        shifts.length === 1
          ? `לא יצאת מהמשמרת והמערכת סגרה אותה. ${describe(shifts[0])}.`
          : "לא יצאת מהמשמרות והמערכת סגרה אותן. אם השעות לא נכונות, מבקשים תיקון.",
      href: "/admin/shifts",
      actionLabel: "בקש תיקון",
      items:
        shifts.length === 1
          ? []
          : shifts.map((s) => ({
              id: s.id,
              label: dayName(date(s), today),
              detail: describe(s),
              href: "/admin/shifts",
              actionLabel: "בקש תיקון",
            })),
      rank: -daysBetween(date(oldest), today),
    },
  ];
}

/** "אתמול" or "-3.12", after "היה ל". */
const lateDay = (date: string, today: string) => (date === addDays(today, -1) ? "אתמול" : `-${shortDate(date)}`);

export interface OpenTaskRow {
  readonly id: string;
  readonly title: string;
  readonly due_date: string;
  readonly created_by_name: string;
}

/** Each task a manager or admin gave this trainer, on its own line. */
export function assignedTasks(rows: readonly OpenTaskRow[], today: string): StaffTask[] {
  return rows.map((row) => {
    const tone: TaskTone = row.due_date < today ? "late" : row.due_date === today ? "today" : "soon";
    return {
      id: `mine:trainer_task:${row.id}`,
      source: "trainer_tasks",
      section: "mine",
      tone,
      dueLabel: tone === "late" ? `היה ל${lateDay(row.due_date, today)}` : dayName(row.due_date, today),
      icon: "checklist",
      title: row.title,
      detail: `משימה מ${row.created_by_name}`,
      href: "/admin/tasks",
      actionLabel: "פתח",
      items: [],
      rank: -daysBetween(row.due_date, today),
    };
  });
}

export interface PendingReports {
  readonly pending: number;
  /** When an approval reaches the family, from approvalSendLabel(). */
  readonly sendLabel: string;
  readonly sendsNow: boolean;
}

export function weeklyReportsTask(reports: PendingReports): StaffTask[] {
  if (reports.pending === 0) return [];
  return [
    {
      id: "branch:weekly_reports",
      source: "weekly_reports",
      section: "branch",
      tone: "today",
      dueLabel: reports.sendsNow ? "יוצא מיד" : null,
      icon: "news",
      title:
        reports.pending === 1 ? "דוח שבועי אחד מחכה לאישור" : `${reports.pending} דוחות שבועיים מחכים לאישור`,
      detail: `${reports.sendLabel}.`,
      href: "/admin/weekly-reports",
      actionLabel: "לתור הדוחות",
      items: [],
      rank: 0,
    },
  ];
}

export interface AssignedRetentionRow {
  readonly id: string;
  readonly traineeName: string;
  /** The month the plan ends in, YYYY-MM-01. */
  readonly reportMonth: string;
}

export function retentionCallsTask(rows: readonly AssignedRetentionRow[]): StaffTask[] {
  if (rows.length === 0) return [];
  const href = "/admin/retention?tab=ending";
  return [
    {
      id: "mine:retention_calls",
      source: "retention_calls",
      section: "mine",
      tone: "soon",
      dueLabel: null,
      icon: "refresh",
      title: rows.length === 1 ? `שיחת שימור עם ${rows[0].traineeName}` : `${rows.length} שיחות שימור שהוקצו לך`,
      detail: "הוקצו לך בעמוד השימור ואין עדיין שיחה רשומה או הערה.",
      href,
      actionLabel: rows.length === 1 ? "לשימור" : "פתח רשימה",
      items:
        rows.length === 1
          ? []
          : rows.map((r) => ({ id: r.id, label: r.traineeName, detail: null, href, actionLabel: "לשימור" })),
      rank: 0,
    },
  ];
}

export interface UndocumentedCall {
  readonly id: string;
  readonly contactName: string;
  readonly startedAt: string;
  readonly kind: "lead" | "retention";
}

export function undocumentedCallsTask(calls: readonly UndocumentedCall[], today: string): StaffTask[] {
  if (calls.length === 0) return [];
  const hrefOf = (c: UndocumentedCall) => (c.kind === "lead" ? "/admin/leads" : "/admin/retention");
  const oldest = calls.reduce((a, b) => (a.startedAt <= b.startedAt ? a : b));
  const oldestDay = israelDateStr(oldest.startedAt);
  return [
    {
      id: "mine:undocumented_calls",
      source: "undocumented_calls",
      section: "mine",
      tone: "soon",
      dueLabel: null,
      icon: "phone",
      title: calls.length === 1 ? `לתעד את השיחה עם ${calls[0].contactName}` : `לתעד ${calls.length} שיחות שעשית`,
      detail: "התקשרת ולא רשמת מה יצא. בלי תיעוד אף אחד לא יודע שכבר דיברו איתם.",
      href: calls.length === 1 ? hrefOf(calls[0]) : hrefOf(oldest),
      actionLabel: "תעד",
      items:
        calls.length === 1
          ? []
          : calls.map((c) => ({
              id: c.id,
              label: c.contactName,
              detail: `${dayName(israelDateStr(c.startedAt), today)} ${israelClock(c.startedAt)}`,
              href: hrefOf(c),
              actionLabel: "תעד",
            })),
      rank: -daysBetween(oldestDay, today),
    },
  ];
}
