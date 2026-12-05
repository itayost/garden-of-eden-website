/**
 * Which day a Shift report is for. Pure; the caller passes Israel's today and
 * the Israel minutes of the day. A coach reports any of the last
 * REPORT_WINDOW_DAYS days, today included (owner, 2026-12-04, so every
 * "missing report" task on the staff dashboard can be resolved). Half the
 * reports are filed the next morning, so the form opens on yesterday until
 * noon.
 */

import { addDays } from "@/lib/utils/iso-date";

/** Today and the six days before it. */
export const REPORT_WINDOW_DAYS = 7;

const NOON = 12 * 60;

export function defaultReportDate(today: string, minutesOfDay: number): string {
  return minutesOfDay < NOON ? addDays(today, -1) : today;
}

/** Today first, then each day back to the edge of the window. */
export function editableReportDates(today: string): string[] {
  return Array.from({ length: REPORT_WINDOW_DAYS }, (_, back) => addDays(today, -back));
}

export function isEditableReportDate(date: string, today: string): boolean {
  return editableReportDates(today).includes(date);
}

export function reportDateFromParam(param: string | undefined, today: string, minutesOfDay: number): string {
  return param !== undefined && isEditableReportDate(param, today)
    ? param
    : defaultReportDate(today, minutesOfDay);
}

const WEEKDAY_LETTERS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"] as const;

/**
 * How the form names a day: `label` on the day picker ("היום", "אתמול, 3.12",
 * "יום ב׳, 30.11") and `dayName` in "מהיומן של ...".
 */
export function reportDayNames(date: string, today: string): { label: string; dayName: string } {
  const [, month, day] = date.split("-");
  const short = `${Number(day)}.${Number(month)}`;
  if (date === today) return { label: "היום", dayName: "היום" };
  if (date === addDays(today, -1)) return { label: `אתמול, ${short}`, dayName: "אתמול" };
  const weekday = WEEKDAY_LETTERS[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return { label: `יום ${weekday}, ${short}`, dayName: `יום ${weekday}, ${short}` };
}

/** The facility is cleaned on Monday, Wednesday and Friday (getUTCDay: 1, 3, 5). */
const CLEANING_WEEKDAYS: readonly number[] = [1, 3, 5];

export function isCleaningDay(date: string): boolean {
  return CLEANING_WEEKDAYS.includes(new Date(`${date}T00:00:00Z`).getUTCDay());
}

/**
 * The facility line the coach confirms for a report day: the cleaning is
 * asked about only on a cleaning day (owner, 2026-12-05).
 */
export function facilityStatement(date: string): string {
  return isCleaningDay(date) ? "המתקן נשאר נקי ומסודר, וניקיתי אותו היום" : "המתקן נשאר נקי ומסודר";
}
