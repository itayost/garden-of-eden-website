import { addDays, daysBetween } from "@/lib/utils/iso-date";
import { startOfWeek, weekDates } from "@/lib/utils/schedule-week";
import { weekdayOf } from "@/lib/utils/weekly-schedule";

/**
 * The training week the player and the coach both see (online track, stage
 * 3): Sunday to Saturday, the same week as the calendar board, booking and
 * player levels. Pure.
 */

/** The seven days of the week around any day, Sunday first. */
export function trainingWeekDates(day: string): string[] {
  return weekDates(startOfWeek(day));
}

/**
 * Whether the trainee may still log or finish a session (owner, 2026-12-10):
 * any session of the current week, a missed day too, until Saturday ends.
 * An earlier week is read only, and so is a later one, which the coach may
 * still change.
 */
export function mayLogSession(sessionDate: string, today: string): boolean {
  return startOfWeek(sessionDate) === startOfWeek(today);
}

/** Why a session may not be logged: the action's refusal and the page's notice say the same. */
export const WEEK_CLOSED_MESSAGE = "אפשר לרשום רק אימונים של השבוע הזה";
export const DOCTOR_HOLD_MESSAGE = "האימונים מחכים לאישור רופא. שלחו אותו למאמן בוואטסאפ";

/** How far around a game a day is named; further days get no label. */
const MD_BEFORE = 5;
const MD_AFTER = 2;

/** "MD" on the game day, "MD-1" the day before, "MD+1" the day after, or null. */
export function matchDayLabel(day: string, gameDate: string | null): string | null {
  if (!gameDate) return null;
  const offset = daysBetween(gameDate, day);
  if (offset === 0) return "MD";
  if (offset < 0 && -offset <= MD_BEFORE) return `MD${offset}`;
  if (offset > 0 && offset <= MD_AFTER) return `MD+${offset}`;
  return null;
}

/** One day of the team's usual week, from the intake (question 5). */
export interface TeamDay {
  readonly what: string;
  readonly minutes: number | null;
  readonly intensity: number | null;
}

/** The team's activity on a day, by its weekday; null for an empty day or a day off. */
export function teamDayOn(teamWeek: readonly TeamDay[] | null, day: string): TeamDay | null {
  const entry = teamWeek?.[weekdayOf(day)];
  return entry && entry.what !== "" && entry.what !== "off" ? entry : null;
}

/** A session the copy reads: its id, day and slot. */
export interface CopySource {
  readonly id: string;
  readonly session_date: string;
  readonly slot_id: string | null;
}

/**
 * What "copy last week" builds in the week of `targetDay`: each slotless
 * session of the week before, on the same weekday, unless that day already
 * has a session (a built day is never overwritten). A session of a calendar
 * Slot stays with its Slot. One copy per day. A session whose Slot was
 * deleted has no slot either, so for a hybrid trainee it copies like an
 * online one; an online-only trainee has no Slots.
 */
/**
 * An online workout: a session built for no Slot. A hybrid trainee's Slot
 * sessions are the calendar's (and rarely finished in the app); a session
 * whose Slot was deleted also counts as online.
 */
export const isOnlineWorkout = (s: { readonly slot_id: string | null }) => s.slot_id === null;

export function copyWeekPlan(
  sources: readonly CopySource[],
  targetDay: string,
  builtDates: readonly string[],
): { sourceId: string; date: string }[] {
  const target = trainingWeekDates(targetDay);
  const previous = new Set(trainingWeekDates(addDays(target[0], -7)));
  return [...sources]
    .filter((s) => isOnlineWorkout(s) && previous.has(s.session_date))
    .sort((a, b) => a.session_date.localeCompare(b.session_date))
    .reduce<{ sourceId: string; date: string }[]>((plan, s) => {
      const date = addDays(s.session_date, 7);
      const taken = builtDates.includes(date) || plan.some((p) => p.date === date);
      return taken ? plan : [...plan, { sourceId: s.id, date }];
    }, []);
}

/** The part of a session a week strip counts. */
export interface WeekSessionLite {
  readonly session_date: string;
  readonly completed_at: string | null;
}

/** A week's sessions as the users list counts them: built and done. */
export interface WeekTally {
  readonly built: number;
  readonly done: number;
}

export function weekTally(sessions: readonly WeekSessionLite[]): WeekTally {
  return { built: sessions.length, done: sessions.filter((s) => s.completed_at !== null).length };
}

/** How the users list names a week: "2 מתוך 3", "לא נבנה" with nothing built, a dash when unknown (a failed read). */
export function weekTallyLabel(tally: WeekTally | undefined): string {
  if (!tally) return "-";
  return tally.built === 0 ? "לא נבנה" : `${tally.done} מתוך ${tally.built}`;
}

/** One day of the strip: the sessions built and done, the team's day and the game label. */
export interface WeekDaySummary {
  readonly date: string;
  readonly built: number;
  readonly completed: number;
  readonly team: TeamDay | null;
  readonly matchDay: string | null;
}

/** The strip's seven days, from the week's sessions, the intake's team week and the next game. */
export function weekDaySummaries(
  day: string,
  sessions: readonly WeekSessionLite[],
  teamWeek: readonly TeamDay[] | null,
  gameDate: string | null,
): WeekDaySummary[] {
  return trainingWeekDates(day).map((date) => {
    const onDay = sessions.filter((s) => s.session_date === date);
    return {
      date,
      built: onDay.length,
      completed: onDay.filter((s) => s.completed_at !== null).length,
      team: teamDayOn(teamWeek, date),
      matchDay: matchDayLabel(date, gameDate),
    };
  });
}
