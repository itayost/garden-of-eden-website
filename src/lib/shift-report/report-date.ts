/**
 * Which day a Shift report is for. Pure; the caller passes Israel's today and
 * the Israel minutes of the day. A coach reports today or yesterday only: half
 * the reports are filed the next morning, so the form opens on yesterday until
 * noon.
 */

import { addDays } from "@/lib/utils/iso-date";

const NOON = 12 * 60;

export function defaultReportDate(today: string, minutesOfDay: number): string {
  return minutesOfDay < NOON ? addDays(today, -1) : today;
}

/** Today first, then yesterday. */
export function editableReportDates(today: string): [string, string] {
  return [today, addDays(today, -1)];
}

export function reportDateFromParam(param: string | undefined, today: string, minutesOfDay: number): string {
  return param !== undefined && editableReportDates(today).includes(param)
    ? param
    : defaultReportDate(today, minutesOfDay);
}
