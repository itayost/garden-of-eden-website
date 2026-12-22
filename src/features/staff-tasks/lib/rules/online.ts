import { groupBy } from "@/lib/utils/collections";
import { addDays, shortDate } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { intakeStatus } from "@/features/online-intake/lib/status";
import { isOnlineWorkout, trainingWeekDates, weekTally } from "@/lib/schedule/training-week";
import { weekdayOf } from "@/lib/utils/weekly-schedule";
import { traineeHref, type BranchSignal, type BranchSignalKey, type SignalEntry } from "./branch-signals";

/**
 * The online track's staff tasks (stage 4, owner 2026-12-10): what an online
 * coach still has to do for the trainees of an online branch, as branch
 * signals of that branch, so a coach of it sees them as tasks and an admin
 * as rows of the branch table. Pure.
 *
 * - waiting for a doctor's clearance: the trainee's workouts are locked;
 * - an intake nobody marked read (one waiting for the doctor is listed there
 *   instead, since marking the clearance means reading it);
 * - next week not built, from Thursday, for a trainee whose online plan runs
 *   next Sunday;
 * - last week built and none of it done, until the trainee finishes a
 *   workout this week, for a trainee whose online plan runs today (not while
 *   waiting for the doctor: they could not).
 *
 * Only online workouts count (isOnlineWorkout): a hybrid trainee's Slot
 * sessions are the calendar's.
 */

/** The day of the week from which next week's missing workouts are a task (Thursday). */
const BUILD_FROM_WEEKDAY = 4;

export interface OnlineTrainee {
  readonly id: string;
  readonly name: string;
  /** The trainee's online branches only. */
  readonly branchIds: readonly string[];
}

export interface OnlineIntakeRow {
  readonly trainee_id: string;
  readonly submitted_at: string;
  readonly doctor_reasons: readonly string[];
  readonly doctor_cleared_at: string | null;
  readonly read_at: string | null;
}

export interface OnlineSessionRow {
  readonly trainee_id: string;
  readonly session_date: string;
  readonly completed_at: string | null;
  readonly slot_id: string | null;
}

export interface OnlineInput {
  readonly trainees: readonly OnlineTrainee[];
  readonly intakes: readonly OnlineIntakeRow[];
  /** Sessions from last week's Sunday to next week's Saturday (onlineSessionSpan()). */
  readonly sessions: readonly OnlineSessionRow[];
  /** Trainees whose online plan runs today. */
  readonly planToday: ReadonlySet<string>;
  /** Trainees whose online plan runs on next week's Sunday. */
  readonly planNextWeek: ReadonlySet<string>;
}

/** The weeks the rules look at, around `today`. */
export function onlineWeeks(today: string) {
  const thisWeek = trainingWeekDates(today);
  return {
    thisWeek,
    lastWeek: trainingWeekDates(addDays(thisWeek[0], -7)),
    nextWeek: trainingWeekDates(addDays(thisWeek[0], 7)),
  };
}

/** The session dates the source reads: last week's Sunday to next week's Saturday. */
export function onlineSessionSpan(weeks: ReturnType<typeof onlineWeeks>): { from: string; to: string } {
  return { from: weeks.lastWeek[0], to: weeks.nextWeek[6] };
}

export function onlineSignals(input: OnlineInput, today: string): BranchSignal[] {
  const { thisWeek, lastWeek, nextWeek } = onlineWeeks(today);
  const intakeOf = new Map(input.intakes.map((row) => [row.trainee_id, row]));
  const workoutsOf = groupBy(input.sessions.filter(isOnlineWorkout), (s) => s.trainee_id);
  const inWeek = (id: string, week: readonly string[]) =>
    (workoutsOf.get(id) ?? []).filter((s) => week[0] <= s.session_date && s.session_date <= week[6]);
  const buildDue = weekdayOf(today) >= BUILD_FROM_WEEKDAY;

  const rows: { key: BranchSignalKey; branchId: string; entry: SignalEntry }[] = [];
  const add = (key: BranchSignalKey, trainee: OnlineTrainee, entry: Omit<SignalEntry, "id" | "label">) => {
    for (const branchId of trainee.branchIds) {
      rows.push({ key, branchId, entry: { id: trainee.id, label: trainee.name, ...entry } });
    }
  };

  for (const trainee of input.trainees) {
    const intake = intakeOf.get(trainee.id) ?? null;
    const waiting = intakeStatus(intake) === "waiting_doctor";
    if (intake && (waiting || intake.read_at === null)) {
      const sentOn = israelDateStr(intake.submitted_at);
      add(waiting ? "online_doctor_clearance" : "online_intake_unread", trainee, {
        detail: `השאלון נשלח ב-${shortDate(sentOn)}`,
        // The trainee page keeps the intake in its details tab.
        href: `${traineeHref(trainee.id)}?tab=details`,
        date: sentOn,
      });
    }

    if (buildDue && input.planNextWeek.has(trainee.id) && inWeek(trainee.id, nextWeek).length === 0) {
      add("online_week_unbuilt", trainee, {
        detail: null,
        href: `/admin/schedule/session/${trainee.id}?date=${nextWeek[0]}`,
        date: nextWeek[0],
      });
    }

    if (!waiting && input.planToday.has(trainee.id)) {
      const last = weekTally(inWeek(trainee.id, lastWeek));
      if (last.built > 0 && last.done === 0 && weekTally(inWeek(trainee.id, thisWeek)).done === 0) {
        add("online_week_missed", trainee, {
          detail: last.built === 1 ? "אימון אחד נבנה" : `${last.built} אימונים נבנו`,
          href: traineeHref(trainee.id),
          date: lastWeek[6],
        });
      }
    }
  }
  return [...groupBy(rows, (row) => `${row.key}:${row.branchId}`).values()].map((group) => ({
    key: group[0].key,
    branchId: group[0].branchId,
    entries: group.map((row) => row.entry),
  }));
}
