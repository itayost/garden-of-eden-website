/**
 * Attendance and Training sessions of one Report week, as Fact sheet items.
 * Pure.
 */

import type { ArboxEntrance, RosterAttendance } from "@/lib/attendance/types";
import { hebrewWeekday } from "@/lib/utils/date";
import { byDate, distinct, firstWord, textOrNull } from "./format";
import type {
  AttendanceDay,
  FactSheet,
  WeekExercise,
  WeekSession,
  WorkedOnFact,
} from "./types";

/** Distinct, non-blank values joined by commas, or null. */
function joined(values: readonly (string | null)[]): string | null {
  const kept = distinct(values.map(textOrNull).filter((v): v is string => v !== null));
  return kept.length === 0 ? null : kept.join(", ");
}

function rosterDay(date: string, rows: readonly RosterAttendance[]): AttendanceDay {
  const ordered = [...rows].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const trainers = ordered.flatMap((r) => r.trainerFirstNames.map(firstWord)).filter((name) => name !== "");
  return {
    date,
    weekday: hebrewWeekday(date),
    focus: joined(ordered.map((r) => r.focus)),
    trainers: distinct(trainers),
    source: "יומן",
  };
}

function arboxDay(date: string, entrances: readonly ArboxEntrance[]): AttendanceDay {
  return {
    date,
    weekday: hebrewWeekday(date),
    focus: joined(entrances.map((e) => e.className)),
    trainers: [],
    source: "ארבוקס",
  };
}

/** A day the Trainee finished an online workout, done alone from the coach's plan. */
function onlineDay(date: string): AttendanceDay {
  return { date, weekday: hebrewWeekday(date), focus: null, trainers: [], source: "אונליין" };
}

/**
 * Counted Roster days, Arbox days and finished online workout days merged by
 * date, the Roster winning on the same date, then Arbox. A late cancel still
 * costs a session but is not a day trained; it is counted in `lateCancels`.
 */
export function attendanceFacts(
  roster: readonly RosterAttendance[],
  arbox: readonly ArboxEntrance[],
  onlineDates: readonly string[] = [],
): FactSheet["attendance"] {
  const trained = roster.filter((r) => r.counts && !r.lateCancel);
  const rosterDates = distinct(trained.map((r) => r.date));
  const arboxDates = distinct(arbox.map((e) => e.date)).filter((date) => !rosterDates.includes(date));
  const taken = new Set([...rosterDates, ...arboxDates]);
  const days = byDate([
    ...rosterDates.map((date) => rosterDay(date, trained.filter((r) => r.date === date))),
    ...arboxDates.map((date) => arboxDay(date, arbox.filter((e) => e.date === date))),
    ...distinct(onlineDates).filter((date) => !taken.has(date)).map(onlineDay),
  ]);
  return {
    total: days.length,
    lateCancels: roster.filter((r) => r.counts && r.lateCancel).length,
    days,
  };
}

function exerciseLine(exercise: WeekExercise): string | null {
  const name = textOrNull(exercise.name);
  if (name === null) return null;
  const category = textOrNull(exercise.category);
  const target = textOrNull(exercise.target);
  return `תרגיל: ${name}${category ? ` (${category})` : ""}${target ? `, ${target}` : ""}`;
}

/** One entry per Training session, one line per exercise. */
export function sessionFacts(sessions: readonly WeekSession[]): WorkedOnFact[] {
  return byDate(sessions).flatMap((session) => {
    const items = session.exercises.map(exerciseLine).filter((line): line is string => line !== null);
    return items.length === 0 ? [] : [{ date: session.date, source: "אימון אישי", items }];
  });
}
