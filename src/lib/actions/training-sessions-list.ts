"use server";

import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { visibleProfileIds } from "@/features/branches/lib/memberships";
import {
  toDaySessionStatuses,
  type DaySessionStatuses,
  type SessionStatusRow,
} from "@/lib/schedule/day-session-status";
import {
  toRosterExercises,
  type RosterExercise,
  type RosterSession,
  type SessionExerciseRow,
} from "@/lib/schedule/roster-exercise";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { readInChunks } from "@/lib/supabase/in-chunks";
import { isValidDateString, isValidUUID } from "@/lib/validations/common";
import {
  SESSION_SELECT_WITH_EXERCISES,
  type SessionSummary,
  type TrainingSession,
} from "@/types/training-session";

/** One slot's roster; a larger list is a caller bug, not a page to serve. */
const MAX_ROSTER_TRAINEES = 60;

/**
 * The exercise lines the calendar's roster sheet shows — names and targets,
 * without the logs and equipment profiles the builder needs.
 */
const ROSTER_SESSION_SELECT =
  "id, trainee_id, completed_at, blocks, exercises:training_session_exercises(id, order_index, block_index, tempo, rest_seconds, target_sets, target_reps_he, target_reps, target_load_he, target_weight_kg, target_duration_seconds, target_distance_m, notes_he, exercise:workout_exercises(name_he, name_en))";

type SessionResult =
  | { success: true; data: TrainingSession | null }
  | { error: string };

/** Keyed by slot id ("" for a session with no slot), then by trainee id. */
type SummariesResult =
  | { success: true; data: Record<string, Record<string, SessionSummary>> }
  | { error: string };

type RosterSessionsResult =
  | { success: true; data: Record<string, RosterSession> }
  | { error: string };

type SessionExercisesResult = { success: true; data: RosterExercise[] } | { error: string };

type StatusesResult = { success: true; data: DaySessionStatuses } | { error: string };

/**
 * The trainee ids this caller may read, or null for no restriction at all.
 * Admins are unrestricted; a trainer sees their own branches' trainees.
 */
async function readableTraineeIds(): Promise<{ ids: string[] | null } | { error: string }> {
  const scopeResult = await getBranchScopeAction();
  if ("error" in scopeResult) return { error: scopeResult.error };
  return { ids: await visibleProfileIds(createAdminClient(), scopeResult.data.scope, undefined) };
}

function sortExercises(session: TrainingSession): TrainingSession {
  return {
    ...session,
    exercises: [...(session.exercises ?? [])].sort(
      (a, b) => a.order_index - b.order_index,
    ),
  };
}

/** The session of one trainee on one day, exercises included. Null = none built. */
export async function getSessionAction(
  traineeId: string,
  date: string,
  slotId: string | null,
): Promise<SessionResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!isValidUUID(traineeId)) return { error: "מזהה מתאמן לא תקין" };
  if (!isValidDateString(date)) return { error: "תאריך לא תקין" };
  if (slotId !== null && !isValidUUID(slotId)) return { error: "מזהה סלוט לא תקין" };

  // Saving already refuses an out-of-scope trainee, so reading one was only
  // ever a way to see another branch's work.
  const scopeError = await assertTraineeInScope(traineeId);
  if (scopeError) return { error: scopeError };

  const supabase = await createClient();
  const base = typedFrom(supabase, "training_sessions")
    .select(SESSION_SELECT_WITH_EXERCISES)
    .eq("trainee_id", traineeId);

  // With a slot the pair is unique. Without one there is deliberately no
  // unique index (see the migration), so take the most recent rather than
  // failing on a second row a deleted slot left behind.
  const { data, error } = slotId
    ? await base.eq("slot_id", slotId).maybeSingle()
    : await base
        .eq("session_date", date)
        .is("slot_id", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

  if (error) {
    console.error("Get session error:", error);
    return { error: "שגיאה בטעינת האימון" };
  }

  return {
    success: true,
    data: data ? sortExercises(data as TrainingSession) : null,
  };
}

/**
 * Per-trainee session summaries for one day — drives the built/not-built
 * indicators on the schedule page's slot cards.
 */
export async function getSessionSummariesAction(
  date: string,
): Promise<SummariesResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!isValidDateString(date)) return { error: "תאריך לא תקין" };

  // Unfiltered this returned every branch's sessions for the date and left the
  // narrowing to the page, which is not a control.
  const scoped = await readableTraineeIds();
  if ("error" in scoped) return { error: scoped.error };
  if (scoped.ids !== null && scoped.ids.length === 0) return { success: true, data: {} };

  const supabase = await createClient();
  // A trainer's scope is more ids than one request URL holds: a slice per request.
  const { data, error } = await readInChunks(scoped.ids, "trainee_id", () =>
    typedFrom(supabase, "training_sessions")
      .select(
        "id, trainee_id, slot_id, completed_at, slot_workout_synced_at, exercises:training_session_exercises(id)",
      )
      .eq("session_date", date)
      .order("id"),
  );

  if (error) {
    console.error("Get session summaries error:", error);
    return { error: "שגיאה בטעינת סטטוס האימונים" };
  }

  const rows = data as {
    id: string;
    trainee_id: string;
    slot_id: string | null;
    completed_at: string | null;
    slot_workout_synced_at: string | null;
    exercises: { id: string }[];
  }[];

  // Keyed by slot then trainee: a session belongs to a slot, so a trainee in
  // two hours holds two summaries and the trainee id alone no longer names one.
  // The empty string keys the rare session that belongs to no slot.
  const summaries = rows.reduce<Record<string, Record<string, SessionSummary>>>(
    (acc, row) => {
      const slotKey = row.slot_id ?? "";
      return {
        ...acc,
        [slotKey]: {
          ...(acc[slotKey] ?? {}),
          [row.trainee_id]: {
            id: row.id,
            trainee_id: row.trainee_id,
            exerciseCount: row.exercises?.length ?? 0,
            completed_at: row.completed_at,
            // A session the group wrote carries a sync stamp; without one, a
            // trainer built this trainee's day by hand and group saves skip it.
            isCustom: row.slot_workout_synced_at === null,
          },
        },
      };
    },
    {},
  );

  return { success: true, data: summaries };
}

/**
 * The built sessions of one slot's roster, exercise names included, so the
 * calendar's roster sheet can show what each trainee was given without
 * sending a trainer to the builder. Trainees with nothing built are absent
 * from the map rather than present and empty.
 */
export async function getRosterSessionsAction(
  slotId: string,
  traineeIds: string[],
): Promise<RosterSessionsResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!Array.isArray(traineeIds)) return { error: "קלט לא תקין" };
  if (!isValidUUID(slotId)) return { error: "מזהה סלוט לא תקין" };
  if (traineeIds.length > MAX_ROSTER_TRAINEES) return { error: "יותר מדי מתאמנים בבקשה אחת" };
  if (!traineeIds.every(isValidUUID)) return { error: "מזהה מתאמן לא תקין" };
  if (traineeIds.length === 0) return { success: true, data: {} };

  // A server action is a public endpoint, so the ids the sheet sent are not a
  // control: a trainer reads only their own branches' trainees. An id outside
  // the scope is dropped rather than refused, so one stray roster row cannot
  // blank the whole sheet.
  const scoped = await readableTraineeIds();
  if ("error" in scoped) return { error: scoped.error };
  const scopedIds = scoped.ids === null ? traineeIds : traineeIds.filter((id) => scoped.ids!.includes(id));
  if (scopedIds.length === 0) return { success: true, data: {} };

  const supabase = await createClient();
  const { data, error } = await typedFrom(supabase, "training_sessions")
    .select(ROSTER_SESSION_SELECT)
    // By slot: the sheet shows what this hour's roster was given, and a
    // trainee booked into another hour that day holds a separate session.
    .eq("slot_id", slotId)
    .in("trainee_id", scopedIds);

  if (error) {
    console.error("Get roster sessions error:", error);
    return { error: "שגיאה בטעינת האימונים" };
  }

  const rows = (data ?? []) as {
    id: string;
    trainee_id: string;
    completed_at: string | null;
    blocks: unknown;
    exercises: SessionExerciseRow[] | null;
  }[];

  return {
    success: true,
    data: Object.fromEntries(
      rows.map((row) => [
        row.trainee_id,
        {
          id: row.id,
          completed_at: row.completed_at,
          exercises: toRosterExercises(row.exercises ?? [], row.blocks),
        },
      ]),
    ),
  };
}

/** The exercise lines of one built session, for the trainee page's history: read when a row is opened. */
export async function getSessionExercisesAction(traineeId: string, sessionId: string): Promise<SessionExercisesResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!isValidUUID(traineeId)) return { error: "מזהה מתאמן לא תקין" };
  if (!isValidUUID(sessionId)) return { error: "מזהה אימון לא תקין" };
  const scopeError = await assertTraineeInScope(traineeId);
  if (scopeError) return { error: scopeError };

  const supabase = await createClient();
  const { data, error } = await typedFrom(supabase, "training_sessions")
    .select(ROSTER_SESSION_SELECT)
    .eq("id", sessionId)
    // The scope was checked for this trainee, so the session must be theirs.
    .eq("trainee_id", traineeId)
    .maybeSingle();

  if (error) {
    console.error("Get session exercises error:", error);
    return { error: "שגיאה בטעינת התרגילים" };
  }
  return { success: true, data: toRosterExercises((data?.exercises ?? []) as SessionExerciseRow[], data?.blocks) };
}

/**
 * Whether each trainee's session is built, across a range of days. The
 * calendar loads one week and switches day on the client, so a per-date read
 * would go stale the moment a trainer taps another day in the strip.
 *
 * Scoped by branch rather than by a caller-supplied id list: a trainer reads
 * the trainees of their own branches and no others.
 */
export async function getWeekSessionStatusesAction(
  startDate: string,
  endDate: string,
): Promise<StatusesResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!isValidDateString(startDate) || !isValidDateString(endDate)) return { error: "תאריך לא תקין" };
  if (endDate < startDate) return { error: "טווח תאריכים לא תקין" };

  const scoped = await readableTraineeIds();
  if ("error" in scoped) return { error: scoped.error };
  const visibleIds = scoped.ids;
  if (visibleIds !== null && visibleIds.length === 0) return { success: true, data: {} };

  const supabase = await createClient();
  // A trainer's scope is more ids than one request URL holds: a slice per request.
  const { data, error } = await readInChunks(visibleIds, "trainee_id", () =>
    typedFrom(supabase, "training_sessions")
      .select("trainee_id, session_date, slot_id, completed_at, exercises:training_session_exercises(id)")
      .gte("session_date", startDate)
      .lte("session_date", endDate)
      .order("id"),
  );

  if (error) {
    console.error("Get week session statuses error:", error);
    return { error: "שגיאה בטעינת סטטוס האימונים" };
  }

  return { success: true, data: toDaySessionStatuses(data as SessionStatusRow[]) };
}

/**
 * The trainee's most recent session before a date — the "שכפל אימון קודם"
 * source in the builder.
 */
export async function getPreviousSessionAction(
  traineeId: string,
  beforeDate: string,
): Promise<SessionResult> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  if (!isValidUUID(traineeId)) return { error: "מזהה מתאמן לא תקין" };
  if (!isValidDateString(beforeDate)) return { error: "תאריך לא תקין" };

  const scopeError = await assertTraineeInScope(traineeId);
  if (scopeError) return { error: scopeError };

  const supabase = await createClient();
  const { data, error } = await typedFrom(supabase, "training_sessions")
    .select(SESSION_SELECT_WITH_EXERCISES)
    .eq("trainee_id", traineeId)
    .lt("session_date", beforeDate)
    .order("session_date", { ascending: false })
    // A day can hold two sessions now, so "the previous one" needs a tiebreak
    // rather than whichever the planner happened to return first.
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Get previous session error:", error);
    return { error: "שגיאה בטעינת האימון הקודם" };
  }

  return {
    success: true,
    data: data ? sortExercises(data as TrainingSession) : null,
  };
}
