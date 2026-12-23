import { redirectWithoutSubject } from "@/features/view-as/lib/subject";
import type { Metadata } from "next";

import { TodayWorkout, type WorkoutLock } from "@/components/dashboard/workout/TodayWorkout";
import { trackForRole } from "@/features/branches/lib/track";
import { waitingForDoctor } from "@/features/online-intake/lib/queries";
import { WeekStrip } from "@/features/training-week/components/WeekStrip";
import { loadProgramOn } from "@/features/training-programs/lib/queries";
import { loadWeekContext, loadWeekSessions } from "@/features/training-week/lib/context";
import { getSubject } from "@/features/view-as/lib/subject";
import {
  getEquipmentExercisesAction,
  getMyDaySessionsAction,
  getPreviousLogsAction,
} from "@/lib/actions/trainee-workout";
import { trainsOnline } from "@/lib/branches/track";
import { pickOpenSession } from "@/lib/schedule/open-session";
import { mayLogSession } from "@/lib/schedule/training-week";
import { israelMinutesOfDay } from "@/lib/utils/israel-time";
import { israelToday } from "@/lib/utils/tasks";
import { isValidDateString, isValidUUID } from "@/lib/validations/common";
import { HubTabs } from "@/components/dashboard/HubTabs";

export const metadata: Metadata = {
  title: "האימון שלי | Garden of Eden",
};

interface PageProps {
  searchParams: Promise<{ focus?: string; equipment?: string; open?: string; date?: string }>;
}

export default async function WorkoutPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const focusId =
    params.focus && isValidUUID(params.focus) ? params.focus : null;
  const equipmentId =
    params.equipment && isValidUUID(params.equipment) ? params.equipment : null;
  const today = israelToday();
  // ?date= opens another day of the week strip; without it, today.
  const day = params.date && isValidDateString(params.date) ? params.date : today;

  const subject = await getSubject();
  if (!subject) return redirectWithoutSubject("/dashboard/workout");

  // The day's sessions, the scanned machine, the doctor hold and, for the
  // online track (stage 3), the week strip and the program's week are
  // independent lookups, and this is the page a trainee opens standing at
  // the equipment: run them together. The free-log path covers a scan that
  // matched no exercise in today's session: it returns that machine's
  // exercises and its profile. An in-person trainee's page stays the day's
  // sessions, as it was.
  const loadWeek = async () =>
    trainsOnline(await trackForRole(subject.userId, subject.profile?.role))
      ? Promise.all([loadWeekContext(subject.userId), loadWeekSessions(subject.userId, day), loadProgramOn(subject.userId, day)])
      : null;
  const [sessionsResult, equipmentResult, held, week] = await Promise.all([
    getMyDaySessionsAction(day),
    equipmentId ? getEquipmentExercisesAction(equipmentId) : null,
    waitingForDoctor(subject.userId),
    loadWeek(),
  ]);

  const sessions = "success" in sessionsResult ? sessionsResult.data : [];
  const loadError = "error" in sessionsResult ? sessionsResult.error : null;
  const lock: WorkoutLock | null = held ? "doctor" : mayLogSession(day, today) ? null : "other_week";

  const weekStrip = week ? (
    <WeekStrip
      selected={day}
      today={today}
      sessions={week[1]}
      context={week[0]}
      hrefFor={(date) => (date === today ? "/dashboard/workout" : `/dashboard/workout?date=${date}`)}
    />
  ) : null;

  const requestedId =
    params.open && isValidUUID(params.open) ? params.open : null;
  const chosen =
    requestedId && sessions.some((session) => session.id === requestedId)
      ? requestedId
      : null;

  // An explicit choice beats the clock; a stale id from an old link does not.
  // The clock is read here, on the server, so the picker stays pure.
  const openId =
    chosen ??
    pickOpenSession(
      sessions.map((session) => ({
        id: session.id,
        slotStartTime: session.slotStartTime,
        exerciseIds: session.exercises.map((exercise) => exercise.id),
      })),
      // Another day has no "now": its earliest hour opens.
      day === today ? israelMinutesOfDay(new Date()) : 0,
      focusId,
    );

  const equipmentExercises =
    equipmentResult && "success" in equipmentResult ? equipmentResult.data : [];
  const freeLogEquipment =
    equipmentResult && "success" in equipmentResult
      ? equipmentResult.equipment
      : null;

  // "בפעם הקודמת" — the trainee's last log per exercise, excluding today's
  // rows so the hint never echoes the entry being edited. Depends on the
  // session, so it cannot join the batch above. Only the open one: switching
  // hours is a navigation, so this runs again with the other session.
  const openSession = sessions.find((session) => session.id === openId) ?? null;
  const previousResult = openSession
    ? await getPreviousLogsAction(
        openSession.exercises.map((exercise) => exercise.exercise_id),
        openSession.exercises.map((exercise) => exercise.id),
      )
    : null;
  const previousLogs =
    previousResult && "success" in previousResult ? previousResult.data : {};

  return (
    <div className="space-y-4">
      <HubTabs />
      <TodayWorkout
        day={day}
        lock={lock}
        weekStrip={weekStrip}
        program={week?.[2] ?? null}
        sessions={sessions}
        openId={openId}
        loadError={loadError}
        focusId={focusId}
        equipmentId={equipmentId}
        equipmentExercises={equipmentExercises}
        previousLogs={previousLogs}
        freeLogEquipment={freeLogEquipment}
      />
    </div>
  );
}
