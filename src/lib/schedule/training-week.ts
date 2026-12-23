import { daysBetween } from "@/lib/utils/iso-date";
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

/** The day types a coach may give a day by hand, in order; the database checks them too. */
export const DAY_LABELS = ["MD-5", "MD-4", "MD-3", "MD-2", "MD-1", "MD", "MD+1", "MD+2"] as const;
export type DayLabel = (typeof DAY_LABELS)[number];

export const isDayLabel = (value: unknown): value is DayLabel => DAY_LABELS.some((label) => label === value);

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

/**
 * An online workout: a session built for no Slot. A hybrid trainee's Slot
 * sessions are the calendar's (and rarely finished in the app); a session
 * whose Slot was deleted also counts as online.
 */
export const isOnlineWorkout = (s: { readonly slot_id: string | null }) => s.slot_id === null;

/** The part of a session a week strip counts. */
export interface WeekSessionLite {
  readonly session_date: string;
  readonly completed_at: string | null;
  /** The day type the coach chose, in place of the game's. */
  readonly day_label?: string | null;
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
      matchDay: onDay.find((s) => s.day_label)?.day_label ?? matchDayLabel(date, gameDate),
    };
  });
}
