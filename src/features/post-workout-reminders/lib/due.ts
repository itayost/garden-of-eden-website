/**
 * Who gets the post-workout form reminder, and when it may go out. Pure.
 *
 * A trainee is due once a coach they trained with is done for the day: the
 * coach's shift ended (clocked out by hand or by the auto clock-out) at least
 * `MIN_SESSION_MINUTES` after the trainee's Slot started, or the coach filed
 * the Shift report that names the trainee. Each trainee gets one reminder an
 * Israel day, and none after filling the form that day.
 */
import type { IsraelTime } from "@/lib/utils/israel-time";
import { timeToMinutes } from "@/lib/schedule/booking-rules";
import { trainerRoster, type RosterSlot } from "@/lib/shift-report/roster";

export interface EndedShift {
  trainerId: string;
  /** Israel minutes since midnight when the shift ended. */
  endedMinutes: number;
}

export interface FiledReport {
  trainerId: string;
  /** Every trainee the coach picked on the Shift report. */
  traineeIds: readonly string[];
}

export interface DueReminder {
  traineeId: string;
  /** The coach whose shift end or report made it due. */
  trainerId: string;
}

export interface ReminderChecks {
  /** Active, not deleted trainees. */
  eligible: Pick<ReadonlySet<string>, "has">;
  /** Filled the post-workout form today. */
  filled: ReadonlySet<string>;
  /** Already have today's reminder row. */
  reminded: ReadonlySet<string>;
}

/**
 * A Slot counts toward a shift only when it started at least this long before
 * the shift ended, so a shift that ends as a Slot starts (a morning shift
 * auto-ended at 11:00 before an 11:00 Slot) or just after it does not remind
 * trainees who are still training. Slots have no stored end.
 */
export const MIN_SESSION_MINUTES = 30;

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
    const started = slots.filter((s) => timeToMinutes(s.start_time) + MIN_SESSION_MINUTES <= shift.endedMinutes);
    return trainerRoster(started, shift.trainerId).trainees.map((t) => ({ traineeId: t.id, trainerId: shift.trainerId }));
  });
  const fromReports = reports.flatMap((report) =>
    report.traineeIds.map((traineeId) => ({ traineeId, trainerId: report.trainerId })),
  );
  const firstByTrainee = new Map<string, DueReminder>();
  for (const candidate of [...fromShifts, ...fromReports]) {
    if (!firstByTrainee.has(candidate.traineeId)) firstByTrainee.set(candidate.traineeId, candidate);
  }
  return [...firstByTrainee.values()];
}

/** The candidates who may be reminded now. */
export function dueReminders(candidates: readonly DueReminder[], checks: ReminderChecks): DueReminder[] {
  return candidates.filter(
    (c) => checks.eligible.has(c.traineeId) && !checks.filled.has(c.traineeId) && !checks.reminded.has(c.traineeId),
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
