/**
 * loadWeekInputs(): one Report week of many Trainees, read in parallel through
 * the service role and cut into one TraineeWeekInput each, the input of
 * buildFactSheet(). A failed read throws: a job that writes reports from half
 * the facts is worse than one that stops and logs.
 */
import "server-only";

import { loadDrillPool, readDrillsDone } from "@/features/development-book/lib/queries/drill-pool";
import { resolveAgeGroup } from "@/lib/age-group-override";
import { loadRosterAttendance } from "@/lib/attendance/roster";
import type { ArboxEntrance, RosterAttendance } from "@/lib/attendance/types";
import { addDays } from "@/lib/utils/iso-date";
import { CATEGORY_COLUMNS, type ShiftReportForNotes } from "@/lib/utils/trainee-notes";
import { sheetDrills } from "../fact-sheet/drills";
import { nextTrainingRange } from "../fact-sheet/history";
import type { TraineeWeekInput } from "../fact-sheet/types";
import { reportWeekEnd } from "../report-week";
import { readGoalDrills } from "./goal-drills";
import {
  readAssessments,
  readBranchNames,
  readDietitianNotes,
  readGroupStats,
  readMeasurements,
  readNextGames,
  readOpenGoals,
  readProfiles,
  type ProfileRead,
} from "./player-reads";
import { type Db, unique } from "./read";
import { readLastSentWeeks } from "./rows";
import {
  readCheckins,
  readPostForms,
  readPreForms,
  readSessions,
  readShiftReports,
  type DayRange,
  type SessionRead,
} from "./week-reads";

/** A Trainee and the report branches the job found for them. */
export interface WeekTrainee {
  id: string;
  branchIds: string[];
}

/**
 * Who trained, as the job already read it for the classifier (loadRosterAttendance
 * and loadArboxEntrancesInSpans over five weeks). Passed in so the Arbox report is read
 * once a run and the sheet agrees with the classification; cut to the week here.
 */
export interface LoadedTraining {
  roster: ReadonlyMap<string, readonly RosterAttendance[]>;
  arbox: ReadonlyMap<string, readonly ArboxEntrance[]>;
  /** Days each Trainee finished an online workout (loadOnlineWorkoutDays()). */
  online: ReadonlyMap<string, readonly string[]>;
  /** Trainees in an online branch: only theirs count online days, and their slotless sessions only once finished. */
  onlineTrainees: ReadonlySet<string>;
  /** Trainees the calendar does not hold every training of: no count of trainings so far. */
  partialCalendar: ReadonlySet<string>;
}

/** Whether any category of the Shift report names the Trainee, by id list or per-trainee key. */
function namesTrainee(report: ShiftReportForNotes, traineeId: string): boolean {
  return CATEGORY_COLUMNS.some((column) => {
    const ids: unknown = report[column.traineeIdsKey];
    const perTrainee: unknown = report[column.perTraineeKey];
    const inIds = Array.isArray(ids) && ids.includes(traineeId);
    const inEntries =
      typeof perTrainee === "object" &&
      perTrainee !== null &&
      !Array.isArray(perTrainee) &&
      Object.hasOwn(perTrainee, traineeId);
    return inIds || inEntries;
  });
}

function inRange(range: DayRange) {
  return (item: { date: string }): boolean => item.date >= range.from && item.date <= range.to;
}

/**
 * A session built for a Slot counts only when the Trainee trained in that
 * Slot (not called off, not cancelled, not a late cancel). A personal
 * session counts, except that an online Trainee's counts only once finished:
 * an online workout is done alone, so one never finished was not trained.
 */
function attendedSessions(sessions: readonly SessionRead[], roster: readonly RosterAttendance[], online: boolean) {
  const attended = new Set(roster.filter((r) => r.counts && !r.lateCancel).map((r) => r.slotId));
  return sessions
    .filter((s) => (s.slotId === null ? !online || s.completed : attended.has(s.slotId)))
    .map((s) => s.session);
}

/** Drills marked done in these many days up to the Report week's Thursday are not offered. */
const DRILL_DONE_DAYS = 30;

/** Coaches' notes this far before the Report week still say something about the player now. */
const EARLIER_NOTES_DAYS = 42;
/** Before the first calendar Slot: every day the calendar holds. */
const CALENDAR_START = "2020-01-01";

type WeekParts = Awaited<ReturnType<typeof readWeekParts>> & {
  /** Goal id to the drills of the accepted Goal proposal behind it. */
  goalDrills: ReadonlyMap<string, readonly string[]>;
};

async function readWeekParts(db: Db, ids: readonly string[], branchIds: readonly string[], range: DayRange, today: string) {
  const ahead = nextTrainingRange(range.to);
  const [
    profiles,
    branchNames,
    shiftReports,
    sessions,
    checkins,
    preForms,
    postForms,
    assessments,
    measurements,
    dietitianNotes,
    goals,
    nextGames,
    drillPool,
    drillsDone,
    earlierShiftReports,
    rosterSoFar,
    rosterAhead,
    lastSentWeeks,
  ] = await Promise.all([
    readProfiles(db, ids),
    readBranchNames(db, branchIds),
    readShiftReports(db, range),
    readSessions(db, ids, range),
    readCheckins(db, ids, range),
    readPreForms(db, ids, range),
    readPostForms(db, ids, range),
    readAssessments(db, ids, range.from, range.to),
    readMeasurements(db, ids, range.from, range.to),
    readDietitianNotes(db, ids),
    readOpenGoals(db, ids),
    readNextGames(db, ids, today),
    loadDrillPool(db),
    readDrillsDone(db, ids, addDays(range.to, -(DRILL_DONE_DAYS - 1)), range.to),
    readShiftReports(db, { from: addDays(range.from, -EARLIER_NOTES_DAYS), to: addDays(range.from, -1) }),
    loadRosterAttendance(db, ids, CALENDAR_START, range.to),
    loadRosterAttendance(db, ids, ahead.from, ahead.to),
    readLastSentWeeks(db, ids, range.from),
  ]);
  return {
    profiles,
    branchNames,
    shiftReports,
    sessions,
    checkins,
    preForms,
    postForms,
    assessments,
    measurements,
    dietitianNotes,
    goals,
    nextGames,
    drillPool,
    drillsDone,
    earlierShiftReports,
    rosterSoFar,
    rosterAhead,
    lastSentWeeks,
  };
}

function inputOf(
  trainee: WeekTrainee,
  profile: ProfileRead,
  parts: WeekParts,
  groupStats: ReadonlyMap<string, TraineeWeekInput["assessment"]["groupStats"]>,
  training: LoadedTraining,
  range: DayRange,
  today: string,
): TraineeWeekInput {
  const id = trainee.id;
  const ageGroup = resolveAgeGroup(profile, range.to);
  const roster = (training.roster.get(id) ?? []).filter(inRange(range));
  const assessment = parts.assessments.get(id) ?? { inWeek: null, previous: null };
  const goals = parts.goals.get(id) ?? [];
  return {
    traineeId: id,
    weekStart: range.from,
    fullName: profile.full_name,
    profile: {
      gender: profile.gender,
      birthdate: profile.birthdate,
      position: profile.position,
      ageGroup: ageGroup?.label ?? null,
      branchNames: trainee.branchIds.flatMap((branchId) => {
        const name = parts.branchNames.get(branchId);
        return name === undefined ? [] : [name];
      }),
    },
    roster,
    arbox: (training.arbox.get(id) ?? []).filter(inRange(range)),
    onlineDates: training.onlineTrainees.has(id)
      ? (training.online.get(id) ?? []).filter((date) => date >= range.from && date <= range.to)
      : [],
    shiftReports: parts.shiftReports.filter((report) => namesTrainee(report, id)),
    earlierShiftReports: parts.earlierShiftReports.filter((report) => namesTrainee(report, id)),
    lastSentWeek: parts.lastSentWeeks.get(id) ?? null,
    rosterSoFar: training.partialCalendar.has(id) ? null : (parts.rosterSoFar.get(id) ?? []),
    rosterAhead: parts.rosterAhead.get(id) ?? [],
    today,
    sessions: attendedSessions(parts.sessions.get(id) ?? [], roster, training.onlineTrainees.has(id)),
    checkins: parts.checkins.get(id) ?? [],
    preForms: parts.preForms.get(id) ?? [],
    postForms: parts.postForms.get(id) ?? [],
    assessment: {
      inWeek: assessment.inWeek,
      previous: assessment.previous,
      groupStats: assessment.inWeek && ageGroup ? (groupStats.get(ageGroup.id) ?? null) : null,
    },
    measurement: parts.measurements.get(id) ?? { inWeek: null, previous: null },
    dietitianNote: parts.dietitianNotes.get(id) ?? null,
    goals,
    nextGame: parts.nextGames.get(id) ?? null,
    drillCandidates: sheetDrills(parts.drillPool, {
      goals,
      birthdate: profile.birthdate,
      position: profile.position,
      weekEnd: range.to,
      doneIds: parts.drillsDone.get(id) ?? new Set<string>(),
      goalDrills: parts.goalDrills,
    }),
  };
}

/**
 * One TraineeWeekInput per Trainee for the Report week starting `weekStart`
 * (Friday to Thursday). `today` bounds the next game and the next training. A Trainee whose profile
 * is gone is left out and logged.
 *
 * Drills come from the Trainee's open Goals only (`sheetDrills`): oldest Goal
 * first, one drill per Goal in turn until 6, through the metric-to-book map,
 * the book age group on the week's Thursday and the position, leaving out
 * drills marked done in the 30 days up to that Thursday (so a rebuilt sheet
 * gets the same drills). The drills of the accepted Goal proposal behind a
 * Goal come first for that Goal. No open Goal, no drills.
 */
export async function loadWeekInputs(
  db: Db,
  trainees: readonly WeekTrainee[],
  weekStart: string,
  today: string,
  training: LoadedTraining,
): Promise<Map<string, TraineeWeekInput>> {
  if (trainees.length === 0) return new Map();
  const range: DayRange = { from: weekStart, to: reportWeekEnd(weekStart) };
  const ids = unique(trainees.map((t) => t.id));
  const read = await readWeekParts(db, ids, trainees.flatMap((t) => t.branchIds), range, today);

  const assessedGroups = ids.flatMap((id) => {
    const profile = read.profiles.get(id);
    const group = profile ? resolveAgeGroup(profile, range.to) : null;
    return read.assessments.get(id)?.inWeek && group ? [group.id] : [];
  });
  const openGoalIds = [...read.goals.values()].flatMap((goals) => goals.map((goal) => goal.id));
  const [groupStats, goalDrills] = await Promise.all([
    readGroupStats(db, assessedGroups),
    readGoalDrills(db, openGoalIds),
  ]);
  const parts: WeekParts = { ...read, goalDrills };

  const missing = trainees.filter((t) => !parts.profiles.has(t.id)).map((t) => t.id);
  if (missing.length > 0) console.warn(`[weekly-reports] ${missing.length} trainees have no profile:`, missing);

  return new Map(
    trainees.flatMap((trainee): [string, TraineeWeekInput][] => {
      const profile = parts.profiles.get(trainee.id);
      return profile ? [[trainee.id, inputOf(trainee, profile, parts, groupStats, training, range, today)]] : [];
    }),
  );
}
