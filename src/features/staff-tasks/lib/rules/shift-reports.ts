import { addDays, daysBetween } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";

/**
 * Shift reports (דוח סוף אימון) a trainer owes: one per Israel day on which
 * they had a shift that has ended. Pure; the loaders feed it rows.
 */

/**
 * How far back a missing report is still asked for, in days before today:
 * today and the six days before, the window in which the end-of-shift page
 * lets a trainer file a past day's report (?date=, the two-step shift
 * report's REPORT_WINDOW_DAYS = 7).
 */
export const SHIFT_REPORT_LOOKBACK_DAYS = 6;

export interface ShiftRow {
  readonly id: string;
  readonly trainer_id: string;
  readonly trainer_name: string;
  readonly start_time: string;
  readonly end_time: string | null;
  readonly auto_ended: boolean | null;
}

export interface ReportRow {
  readonly trainer_id: string;
  readonly report_date: string;
}

export interface MissingReportDay {
  readonly trainerId: string;
  readonly date: string;
  /** The day's shifts, start of the first to end of the last, for the line under the date. */
  readonly firstStart: string;
  readonly lastEnd: string;
}

/** The first day still asked for. */
export function lookbackStart(today: string, days: number = SHIFT_REPORT_LOOKBACK_DAYS): string {
  return addDays(today, -days);
}

/**
 * Days with an ended shift and no report, oldest first. A day whose shift is
 * still open is not owed yet: the report comes at the end of the shift.
 */
export function missingReportDays(
  shifts: readonly ShiftRow[],
  reports: readonly ReportRow[],
  today: string,
  days: number = SHIFT_REPORT_LOOKBACK_DAYS,
): MissingReportDay[] {
  const from = lookbackStart(today, days);
  const reported = new Set(reports.map((r) => `${r.trainer_id}|${r.report_date}`));
  const byDay = new Map<string, ShiftRow[]>();
  for (const shift of shifts) {
    const date = israelDateStr(shift.start_time);
    if (date < from || date > today) continue;
    const key = `${shift.trainer_id}|${date}`;
    byDay.set(key, [...(byDay.get(key) ?? []), shift]);
  }

  const missing: MissingReportDay[] = [];
  for (const [key, dayShifts] of byDay) {
    if (reported.has(key)) continue;
    if (dayShifts.some((s) => s.end_time === null)) continue;
    const [trainerId, date] = key.split("|");
    const starts = dayShifts.map((s) => s.start_time).sort();
    const ends = dayShifts.map((s) => s.end_time as string).sort();
    missing.push({ trainerId, date, firstStart: starts[0], lastEnd: ends[ends.length - 1] });
  }
  return missing.sort((a, b) => a.date.localeCompare(b.date) || a.trainerId.localeCompare(b.trainerId));
}

export interface TeamReportRow {
  readonly trainerId: string;
  readonly name: string;
  /** Days with an ended shift in the window. */
  readonly shiftDays: number;
  /** Of those, days with a report. */
  readonly reportedDays: number;
}

/** One row per trainer who worked in the window, the most days missing first. */
export function teamReportRows(
  shifts: readonly ShiftRow[],
  reports: readonly ReportRow[],
  today: string,
  days: number = SHIFT_REPORT_LOOKBACK_DAYS,
): TeamReportRow[] {
  const from = lookbackStart(today, days);
  const reported = new Set(reports.map((r) => `${r.trainer_id}|${r.report_date}`));
  const dayKeys = new Map<string, { name: string; days: Set<string> }>();
  for (const shift of shifts) {
    if (shift.end_time === null) continue;
    const date = israelDateStr(shift.start_time);
    if (date < from || date > today) continue;
    const entry = dayKeys.get(shift.trainer_id) ?? { name: shift.trainer_name, days: new Set<string>() };
    entry.days.add(date);
    dayKeys.set(shift.trainer_id, entry);
  }
  return [...dayKeys.entries()]
    .map(([trainerId, { name, days: worked }]) => ({
      trainerId,
      name,
      shiftDays: worked.size,
      reportedDays: [...worked].filter((d) => reported.has(`${trainerId}|${d}`)).length,
    }))
    .sort(
      (a, b) =>
        b.shiftDays - b.reportedDays - (a.shiftDays - a.reportedDays) || a.name.localeCompare(b.name, "he"),
    );
}

/**
 * Shifts the system closed by itself and nobody has looked at since: no
 * change request names the shift. Newest first.
 */
export function unreviewedAutoEnded(
  shifts: readonly ShiftRow[],
  requestedShiftIds: ReadonlySet<string>,
  today: string,
  days: number = SHIFT_REPORT_LOOKBACK_DAYS,
): ShiftRow[] {
  const from = lookbackStart(today, days);
  return shifts
    .filter((s) => s.auto_ended === true && s.end_time !== null)
    .filter((s) => israelDateStr(s.start_time) >= from && !requestedShiftIds.has(s.id))
    .sort((a, b) => b.start_time.localeCompare(a.start_time));
}

/** Days from a date to today, for ranking older work first. */
export function ageInDays(date: string, today: string): number {
  return daysBetween(date, today);
}
