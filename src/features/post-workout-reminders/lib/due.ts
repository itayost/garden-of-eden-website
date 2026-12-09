/**
 * Who gets the post-workout form reminder, and when it may go out. Pure.
 *
 * A trainee is due once a coach they trained with is done for the day: the
 * coach's shift ended (clocked out by hand or by the auto clock-out) after
 * the trainee's Slot started, or the coach filed the Shift report that names
 * the trainee. Each trainee gets one reminder an Israel day, and none after
 * filling the form that day.
 */
import type { IsraelTime } from "@/lib/utils/israel-time";
import { trainerRoster, type RosterSlot } from "@/lib/shift-report/roster";

export interface EndedShift {
  trainerId: string;
  /** "19:05": the Israel time the shift ended. */
  endedAt: string;
}

export interface FiledReport {
  trainerId: string;
  /** Every trainee the coach picked on the Shift report. */
  traineeIds: readonly string[];
}

export interface DueInput {
  /** Today's shifts that have ended. */
  shifts: readonly EndedShift[];
  /** Today's Slots with their trainers and Roster. */
  slots: readonly RosterSlot[];
  /** Today's filed Shift reports. */
  reports: readonly FiledReport[];
  /** Active, not deleted trainees. */
  eligible: ReadonlySet<string>;
  /** Filled the post-workout form today. */
  filled: ReadonlySet<string>;
  /** Already have today's reminder row. */
  reminded: ReadonlySet<string>;
}

export interface DueReminder {
  traineeId: string;
  /** The coach whose shift end or report made it due. */
  trainerId: string;
}

/**
 * Every trainee a coach is done with today, once each, before the checks of
 * who may be reminded: the first coach that made them due is kept.
 */
export function reminderCandidates(
  shifts: readonly EndedShift[],
  slots: readonly RosterSlot[],
  reports: readonly FiledReport[],
): DueReminder[] {
  const fromShifts = shifts.flatMap((shift) => {
    const started = slots.filter((s) => s.start_time.slice(0, 5) <= shift.endedAt);
    return trainerRoster(started, shift.trainerId).trainees.map((t) => ({ traineeId: t.id, trainerId: shift.trainerId }));
  });
  const fromReports = reports.flatMap((report) =>
    report.traineeIds.map((traineeId) => ({ traineeId, trainerId: report.trainerId })),
  );
  const all = [...fromShifts, ...fromReports];
  return all.filter((c, i) => all.findIndex((other) => other.traineeId === c.traineeId) === i);
}

export function dueReminders(input: DueInput): DueReminder[] {
  return reminderCandidates(input.shifts, input.slots, input.reports).filter(
    (c) => input.eligible.has(c.traineeId) && !input.filled.has(c.traineeId) && !input.reminded.has(c.traineeId),
  );
}

const FRIDAY = 5;
const SATURDAY = 6;
const FIRST_HOUR = 8;
const WEEKDAY_LAST_HOUR = 22;
const FRIDAY_LAST_HOUR = 16;

/**
 * Reminders go out Sunday to Thursday 08:00 to 22:00 and Friday 08:00 to
 * 16:00, never on Shabbat. A coach who ends a shift outside those hours
 * leaves that day's trainees without a reminder rather than a late message.
 */
export function reminderWindowOpen(time: IsraelTime): boolean {
  if (time.dayOfWeek === SATURDAY) return false;
  const lastHour = time.dayOfWeek === FRIDAY ? FRIDAY_LAST_HOUR : WEEKDAY_LAST_HOUR;
  return time.hour >= FIRST_HOUR && time.hour < lastHour;
}
