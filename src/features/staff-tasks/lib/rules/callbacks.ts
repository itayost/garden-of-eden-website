import { isAccountBlocked, type AccountState } from "@/lib/auth/account-block";
import { callbackOf, callbackWhen, isLateCallback, nearDay } from "@/lib/leads/callback";
import { hebrewWeekday } from "@/lib/utils/date";
import { addDays, daysBetween, shortDate } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import type { StaffTask, TaskCall } from "../types";

/**
 * Leads staff promised to call back (src/lib/leads/callback.ts), as at most
 * two tasks: what is late or due today, open and by the hour, and what comes
 * in the week ahead, folded. Pure.
 */

/** Further ahead than this many days, a reminder waits off the board. */
export const CALLBACK_AHEAD_DAYS = 7;

export interface CallbackRow {
  readonly id: string;
  readonly name: string;
  readonly phone: string | null;
  readonly tab_slug: string | null;
  readonly callback_on: string;
  readonly callback_time: string | null;
  readonly callback_note: string | null;
  readonly callback_set_by: string | null;
  readonly callback_set_at: string;
  readonly assigned_trainer_id: string | null;
  readonly assigned_trainer: AccountState | null;
}

export interface NoAnswerRow {
  readonly lead_id: string;
  readonly created_at: string;
}

/** The Lead owner's while their account is in use; else whoever set it. */
export function isCallbackOf(row: CallbackRow, userId: string): boolean {
  const owned = row.assigned_trainer !== null && !isAccountBlocked(row.assigned_trainer);
  return (owned ? row.assigned_trainer_id : row.callback_set_by) === userId;
}

const callbackHref = (row: Pick<CallbackRow, "id" | "tab_slug">) =>
  `/admin/leads?${new URLSearchParams({ ...(row.tab_slug ? { tab: row.tab_slug } : {}), lead: row.id })}`;

/** "לא ענה אתמול ב-17:05": the last try since the reminder was set. */
function noAnswerLabel(row: CallbackRow, tries: readonly NoAnswerRow[], today: string): string | null {
  const last = tries
    .filter((t) => t.lead_id === row.id && Date.parse(t.created_at) >= Date.parse(row.callback_set_at))
    .reduce<string | null>((at, t) => (at === null || t.created_at > at ? t.created_at : at), null);
  if (last === null) return null;
  const day = israelDateStr(last);
  return `לא ענה ${nearDay(day, today) ?? `ב-${shortDate(day)}`} ב-${israelClock(last)}`;
}

/** Earliest first; a day with no hour comes after that day's hours. */
const byWhen = (a: CallbackRow, b: CallbackRow) =>
  a.callback_on.localeCompare(b.callback_on) ||
  (a.callback_time ?? "24:00").localeCompare(b.callback_time ?? "24:00") ||
  a.name.localeCompare(b.name, "he");

export function callbackTasks(
  rows: readonly CallbackRow[],
  tries: readonly NoAnswerRow[],
  today: string,
  clock: string,
): StaffTask[] {
  const sorted = [...rows].sort(byWhen);
  const due = sorted.filter((row) => row.callback_on <= today);
  const ahead = sorted.filter((row) => row.callback_on > today);

  const call = (row: CallbackRow): TaskCall => {
    const { on, time, note } = callbackOf(row)!;
    const day = on === today ? null : (nearDay(on, today) ?? (on < today ? shortDate(on) : hebrewWeekday(on)));
    return {
      leadId: row.id,
      name: row.name,
      phone: row.phone,
      when: day === null && time === null ? ["היום"] : [day, time].filter((part) => part !== null),
      late: isLateCallback({ on, time }, today, clock),
      detail: [noAnswerLabel(row, tries, today), note].filter(Boolean).join(" · ") || null,
      href: callbackHref(row),
    };
  };

  const tasks: StaffTask[] = [];
  if (due.length > 0) {
    const calls = due.map(call);
    const late = calls.filter((c) => c.late).length;
    tasks.push({
      id: "mine:lead_callbacks",
      source: "lead_callbacks",
      section: "mine",
      tone: late > 0 ? "late" : "today",
      dueLabel: late === 0 ? null : due.length === 1 ? "באיחור" : late === 1 ? "אחד באיחור" : `${late} באיחור`,
      icon: "phone",
      title: due.length === 1 ? "ליד אחד לחזור אליו היום" : `${due.length} לידים לחזור אליהם היום`,
      detail: "אחרי השיחה מתעדים, והליד יורד מהרשימה.",
      href: calls[0].href,
      actionLabel: null,
      items: [],
      calls,
      listOpen: true,
      rank: -daysBetween(due[0].callback_on, today),
    });
  }
  if (ahead.length > 0) {
    tasks.push({
      id: "mine:lead_callbacks_ahead",
      source: "lead_callbacks_ahead",
      section: "mine",
      tone: "soon",
      dueLabel: null,
      icon: "phone",
      title: ahead.length === 1 ? "ליד אחד לחזור אליו בשבוע הקרוב" : `${ahead.length} לידים לחזור אליהם בשבוע הקרוב`,
      detail: `${ahead.length === 1 ? "" : "הראשון "}${callbackWhen(callbackOf(ahead[0])!, today)}.`,
      href: callbackHref(ahead[0]),
      actionLabel: null,
      items: [],
      calls: ahead.map(call),
      rank: daysBetween(today, ahead[0].callback_on),
    });
  }
  return tasks;
}

/** The last day the loader reads. */
export const callbacksUntil = (today: string): string => addDays(today, CALLBACK_AHEAD_DAYS);
