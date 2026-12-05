/**
 * What one Trainee did in one training week, from the shared attendance
 * shapes. Pure.
 *
 * A week is the booking week, Sunday to Saturday (`weekBounds()`), so the
 * streak target and the weekly booking cap count the same days. A training is
 * an attended Roster row (counted and not a late cancel: a late cancel is
 * charged but the Trainee did not come) or an Arbox entrance on a day with no
 * attended Roster row, so one training seen in both is counted once.
 */
import type { FreezeSpan, RosterAttendance } from "@/lib/attendance/types";
import { timeToMinutes, weekBounds, type IsraelNow } from "@/lib/schedule/booking-rules";
import { addDays } from "@/lib/utils/iso-date";
import type { PlanKind } from "@/types/plans";
import type { WeekOutcome } from "./streak";
import { weekOutcome, weeklyTarget } from "./weekly-target";

export function weekStartOf(date: string): string {
  return weekBounds(date).start;
}

export function weekEndOf(weekStart: string): string {
  return addDays(weekStart, 6);
}

/** The weeks from `firstWeek` that ended before `today`, oldest first, at most `limit`. */
export function completedWeeks(firstWeek: string, today: string, limit: number): string[] {
  const weeks: string[] = [];
  for (let week = firstWeek; weekEndOf(week) < today && weeks.length < limit; week = addDays(week, 7)) {
    weeks.push(week);
  }
  return weeks;
}

const inWeek = (date: string, weekStart: string) => date >= weekStart && date <= weekEndOf(weekStart);

/** Whether a Roster row is a training the Trainee came to. */
export const attended = (row: RosterAttendance) => row.counts && !row.lateCancel;

/** Whether the row's training has started by `now`: a later booking today is not a training yet. */
export function startedBy(row: RosterAttendance, now: IsraelNow): boolean {
  return row.date < now.date || (row.date === now.date && timeToMinutes(row.startTime) <= now.minutes);
}

export function trainingsInWeek(
  roster: readonly RosterAttendance[],
  arboxDates: readonly string[],
  weekStart: string,
): number {
  const rows = roster.filter((r) => attended(r) && inWeek(r.date, weekStart));
  const rosterDays = new Set(rows.map((r) => r.date));
  const arboxDays = new Set(arboxDates.filter((d) => inWeek(d, weekStart) && !rosterDays.has(d)));
  return rows.length + arboxDays.size;
}

/** The last day a Freeze holds, or null while it is open. */
function freezeEnd(span: FreezeSpan): string | null {
  if (span.endedOn !== null && (span.endsOn === null || span.endedOn < span.endsOn)) return span.endedOn;
  return span.endsOn;
}

export function frozenInWeek(freezes: readonly FreezeSpan[], weekStart: string): boolean {
  const weekEnd = weekEndOf(weekStart);
  return freezes.some((span) => {
    const end = freezeEnd(span);
    return span.startsOn <= weekEnd && (end === null || end >= weekStart);
  });
}

/** One resolved Plan of the queue: its kind and the days it runs. */
export interface PlanSpan {
  kind: PlanKind;
  startsOn: string;
  endsOn: string;
}

/**
 * The week's target: the weekly cap when a capped Plan runs every day of it,
 * else one training. A Plan that starts or ends mid-week asks for one, so a
 * new subscription never opens with a missed week.
 */
export function targetForWeek(plans: readonly PlanSpan[], weekStart: string): number {
  const weekEnd = weekEndOf(weekStart);
  const whole = plans.find((p) => p.startsOn <= weekStart && p.endsOn >= weekEnd && weeklyTarget(p.kind) > 1);
  return weeklyTarget(whole?.kind ?? null);
}

export interface TraineeWeeks {
  roster: readonly RosterAttendance[];
  /** The Trainee's branches, for telling a branch's closed week from a missed one. */
  branchIds: readonly string[];
  arboxDates: readonly string[];
  /** The profile has an Arbox user id, so its trainings may be Arbox entrances. */
  arboxLinked: boolean;
  freezes: readonly FreezeSpan[];
  plans: readonly PlanSpan[];
}

export interface WeekTally {
  trained: number;
  target: number;
  outcome: WeekOutcome;
}

/** Bookings of the week on Slots staff Called off. */
export function calledOffInWeek(roster: readonly RosterAttendance[], weekStart: string): number {
  return roster.filter((r) => r.calledOff && inWeek(r.date, weekStart)).length;
}

/**
 * The Trainee's week. `academyOpen` is false for a week nobody at the
 * Trainee's branches trained in (a holiday, a closure): such a week is
 * excused, as is a week a Freeze touches, and a week the target was missed
 * only because staff Called off a booked Slot.
 */
export function tallyWeek(input: TraineeWeeks, weekStart: string, academyOpen: boolean): WeekTally {
  const trained = trainingsInWeek(input.roster, input.arboxDates, weekStart);
  const target = targetForWeek(input.plans, weekStart);
  const excused =
    !academyOpen ||
    frozenInWeek(input.freezes, weekStart) ||
    trained + calledOffInWeek(input.roster, weekStart) >= target;
  return { trained, target, outcome: weekOutcome({ trained, target, excused }) };
}
