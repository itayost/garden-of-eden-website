/**
 * When a Trainee last trained, and whether they are booked to come again:
 * one Trainee's calendar Roster rows and Arbox entrances, read as of now.
 * Pure, so the absence alert and the retention "אימון אחרון" column share
 * one rule.
 */
import { attended } from "./roster-row";
import type { ArboxEntrance, FreezeSpan, RosterAttendance } from "./types";

/** How far back a last training is looked for, counting today. */
export const RECENT_WINDOW_DAYS = 60;
/** How far ahead a booking counts as "coming back", counting today. */
export const BOOKED_AHEAD_DAYS = 14;

export interface IsraelNow {
  /** YYYY-MM-DD */
  readonly date: string;
  /** "HH:MM" */
  readonly time: string;
}

export interface RecentAttendance {
  /** The last Israel day the Trainee trained on, up to now; null when none in the window read. */
  readonly lastTrainedOn: string | null;
  /** On the Roster of a Slot that has not started yet (not cancelled, not Called off). */
  readonly bookedAhead: boolean;
}

/** A Roster row's Slot has started: an earlier day, or today at or after its start. */
const started = (row: RosterAttendance, now: IsraelNow) =>
  row.date < now.date || (row.date === now.date && row.startTime.slice(0, 5) <= now.time);

/**
 * A training is an attended Roster row (charged and not a late cancel) on a
 * Slot that started, or an Arbox entrance up to today. A booking ahead is a
 * row still on the Roster (charged, not a late cancel) of a Slot to come.
 */
export function recentAttendance(
  roster: readonly RosterAttendance[],
  entrances: readonly ArboxEntrance[],
  now: IsraelNow,
): RecentAttendance {
  const trainedDays = [
    ...roster.filter((row) => attended(row) && started(row, now)).map((row) => row.date),
    ...entrances.filter((entrance) => entrance.date <= now.date).map((entrance) => entrance.date),
  ];
  const lastTrainedOn = trainedDays.reduce<string | null>((last, day) => (last === null || day > last ? day : last), null);
  const bookedAhead = roster.some((row) => attended(row) && !started(row, now));
  return { lastTrainedOn, bookedAhead };
}

/** The last day a Freeze holds, or null while it is open: the earlier of its end and an early end. */
function freezeEnd(span: FreezeSpan): string | null {
  if (span.endedOn !== null && (span.endsOn === null || span.endedOn < span.endsOn)) return span.endedOn;
  return span.endsOn;
}

/** Whether a Freeze holds on this day. */
export function frozenOn(spans: readonly FreezeSpan[], day: string): boolean {
  return spans.some((span) => {
    const end = freezeEnd(span);
    return span.startsOn <= day && (end === null || end >= day);
  });
}
