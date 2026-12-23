/**
 * What the Fact sheet says beyond the week itself: how many trainings the
 * calendar holds so far and the next one already booked. Staff added both by
 * hand to the pilot's reports. Pure.
 */
import { attended } from "@/lib/attendance/roster-row";
import type { RosterAttendance } from "@/lib/attendance/types";
import { hebrewWeekday } from "@/lib/utils/date";
import { addDays } from "@/lib/utils/iso-date";
import { distinct, textOrNull } from "./format";
import type { NextTraining, TrainingsSoFar } from "./types";

/** Fewer trainings than this are not a number worth writing. */
const MIN_TRAININGS = 3;
/** A first training further back than this needs its year beside the month. */
const MONTH_ALONE_DAYS = 330;

/** The week after the report goes out: its Sunday to Saturday, from the Report week's Thursday. */
export function nextTrainingRange(weekEnd: string): { from: string; to: string } {
  return { from: addDays(weekEnd, 3), to: addDays(weekEnd, 9) };
}

/** The month in words, with its year when far back. */
export function monthOf(date: string, weekEnd: string): string {
  const withYear = date < addDays(weekEnd, -MONTH_ALONE_DAYS);
  return new Intl.DateTimeFormat("he-IL", {
    month: "long",
    ...(withYear ? { year: "numeric" as const } : {}),
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** The days trained by the calendar up to the week's end, and since which month. */
export function trainingsSoFar(roster: readonly RosterAttendance[], weekEnd: string): TrainingsSoFar | null {
  const days = distinct(roster.filter((row) => attended(row) && row.date <= weekEnd).map((row) => row.date)).sort();
  const first = days[0];
  return first === undefined || days.length < MIN_TRAININGS ? null : { count: days.length, since: monthOf(first, weekEnd) };
}

/**
 * True when Arbox shows a training day the calendar lacks, so the calendar's
 * count would be too low to write.
 */
export function missesArboxDays(roster: readonly RosterAttendance[], arboxDates: readonly string[]): boolean {
  const calendar = new Set(roster.filter(attended).map((row) => row.date));
  return arboxDates.some((date) => !calendar.has(date));
}

/** The first training booked in the coming week and not behind `today`; the coach is left out, it may still change. */
export function nextTraining(roster: readonly RosterAttendance[], weekEnd: string, today: string): NextTraining | null {
  const { from, to } = nextTrainingRange(weekEnd);
  const [next] = roster
    .filter((row) => attended(row) && row.date >= from && row.date <= to && row.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  return next === undefined ? null : { date: next.date, weekday: hebrewWeekday(next.date), focus: textOrNull(next.focus) };
}
