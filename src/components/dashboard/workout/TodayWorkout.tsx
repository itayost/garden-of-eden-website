"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Dumbbell,
  Lock,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardIcon, PageHeader } from "@/components/dashboard/home-card";
import { cn } from "@/lib/utils";
import { logAsPlannedAction } from "@/lib/actions/trainee-workout-done";
import type { PreviousLogMap } from "@/lib/actions/trainee-workout";
import { hebrewWeekday } from "@/lib/utils/date";
import { weekOfText } from "@/lib/workouts/program-draft";
import { shortDate } from "@/lib/utils/iso-date";
import { WEEK_CLOSED_MESSAGE } from "@/lib/schedule/training-week";
import { IntakePromptCard } from "@/features/online-intake/components/IntakePromptCard";
import { groupByBlock, readBlocks } from "@/lib/workouts/blocks";
import { oneTapMeasures } from "@/lib/workouts/planned-log";
import type {
  SessionEquipmentRef,
  SessionExercise,
  TodaySession,
} from "@/types/training-session";
import { CompletionCelebration } from "./CompletionCelebration";
import { exerciseName, isLogged, toDialogTarget } from "./exercise-view";
import { FinishSummary } from "./FinishSummary";
import { LogExerciseDialog, type LogDialogTarget } from "./LogExerciseDialog";
import { WorkoutBlock } from "./WorkoutBlock";

/** Why the day's sessions are shown read only. */
export type WorkoutLock = "doctor" | "other_week";

interface TodayWorkoutProps {
  /** The day shown, YYYY-MM-DD (today unless the week strip picked another). */
  day: string;
  /** Set when nothing can be logged: the doctor hold, or another week. */
  lock: WorkoutLock | null;
  /** The online track's week strip, rendered on the server; null otherwise. */
  weekStrip: ReactNode;
  /** The program the day falls in, and which of its weeks (from 0); null outside one. */
  program: { name: string; week: number; weeks: number } | null;
  /** The day's sessions, earliest hour first. */
  sessions: TodaySession[];
  /** Which one renders open; the rest appear as links above it. */
  openId: string | null;
  loadError: string | null;
  /** Session exercise to auto-open (arrived via QR scan). */
  focusId: string | null;
  /** Equipment scanned, for free-log mode and log attribution. */
  equipmentId: string | null;
  equipmentExercises: { id: string; name_he: string | null; name_en: string | null }[];
  /** The trainee's last log per exercise, for the "בפעם הקודמת" hint. */
  previousLogs: PreviousLogMap;
  /** Profile of the scanned machine, so free logs get a measure-aware form. */
  freeLogEquipment: SessionEquipmentRef | null;
}

export function TodayWorkout({
  day,
  lock,
  weekStrip,
  program,
  sessions,
  openId,
  loadError,
  focusId,
  equipmentId,
  equipmentExercises,
  previousLogs,
  freeLogEquipment,
}: TodayWorkoutProps) {
  const router = useRouter();
  const canLog = lock === null;
  // The rest of this component works against one session, as it always has.
  // Which one that is became a decision, and it was made on the server.
  const session = sessions.find((candidate) => candidate.id === openId) ?? null;
  const others = sessions.filter((candidate) => candidate.id !== openId);
  /** The session whose summary is open in the exercises' place. */
  const [finishingId, setFinishingId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const focusExercise = useMemo(
    () => session?.exercises.find((exercise) => exercise.id === focusId) ?? null,
    [session, focusId],
  );

  const [logTarget, setLogTarget] = useState<LogDialogTarget | null>(() =>
    // A QR scan lands here with ?focus= — open the right form immediately.
    focusExercise && canLog
      ? toDialogTarget(focusExercise, equipmentId, previousLogs)
      : null,
  );
  const [dialogInstance, setDialogInstance] = useState(0);

  const openLog = (exercise: SessionExercise) => {
    setLogTarget(toDialogTarget(exercise, null, previousLogs));
    setDialogInstance((n) => n + 1);
  };

  const openFreeLog = (exercise: {
    id: string;
    name_he: string | null;
    name_en: string | null;
  }) => {
    setLogTarget({
      exerciseId: exercise.id,
      exerciseName: exercise.name_he ?? exercise.name_en ?? "תרגיל",
      sessionExerciseId: null,
      equipmentId,
      // Free logs come from the scanned machine, whose profile the page
      // passes down alongside its exercises.
      equipment: freeLogEquipment,
    });
    setDialogInstance((n) => n + 1);
  };

  /** One tap logs the coach's target; with no numbers to log by, the form opens. */
  const markDone = async (exercise: SessionExercise) => {
    if (!oneTapMeasures(exercise, exercise.exercise?.equipment_ref ?? null)) {
      openLog(exercise);
      return;
    }
    setPendingId(exercise.id);
    try {
      const result = await logAsPlannedAction(exercise.id);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    } catch {
      toast.error("שגיאה בשמירת הרישום");
    } finally {
      setPendingId(null);
    }
  };

  if (loadError) {
    return (
      <Card className="border-destructive">
        <CardContent className="py-12 text-center text-destructive">
          {loadError}
        </CardContent>
      </Card>
    );
  }

  const loggedCount =
    session?.exercises.filter(isLogged).length ?? 0;
  const totalCount = session?.exercises.length ?? 0;
  const allLogged = totalCount > 0 && loggedCount === totalCount;
  const isCompleted = Boolean(session?.completed_at);
  const progressPct = totalCount ? (loggedCount / totalCount) * 100 : 0;

  const totalSets =
    session?.exercises.reduce(
      (sum, exercise) => sum + (exercise.logs?.[0]?.sets ?? 0),
      0,
    ) ?? 0;
  const totalWeight =
    session?.exercises.reduce(
      (sum, exercise) => sum + (exercise.logs?.[0]?.weight_kg ?? 0),
      0,
    ) ?? 0;

  if (session && finishingId === session.id && allLogged && canLog && !isCompleted) {
    return (
      <FinishSummary
        sessionId={session.id}
        line={`${totalCount === 1 ? "תרגיל אחד" : `${totalCount} תרגילים`} · ${hebrewWeekday(session.session_date)}, ${shortDate(session.session_date)}`}
        onBack={() => setFinishingId(null)}
        onDone={() => {
          toast.success("סיימת את האימון! עבודה מעולה");
          router.refresh();
        }}
      />
    );
  }

  return (
    // pb-24 clears the sticky CTA on mobile; desktop keeps the button in flow.
    <div className={cn("space-y-4", session && !isCompleted && canLog && "pb-24 md:pb-0")}>
      <PageHeader
        title="האימון שלי"
        subtitle={[
          hebrewWeekday(session?.session_date ?? day),
          session?.built_by_name,
          program && [program.name, weekOfText(program.week, program.weeks)].filter(Boolean).join(", "),
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      {weekStrip}

      {lock === "doctor" && <IntakePromptCard status="waiting_doctor" />}
      {lock === "other_week" && session && !isCompleted && (
        <p className="flex items-center gap-2 rounded-xl bg-chip px-3 py-2 text-sm text-forest">
          <Lock className="h-4 w-4 shrink-0" />
          {WEEK_CLOSED_MESSAGE}
        </p>
      )}

      {others.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="אימונים נוספים היום">
          {others.map((other) => (
            <li key={other.id}>
              <Link
                href={`/dashboard/workout?date=${day}&open=${other.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-forest/10 bg-card px-3 text-sm font-bold text-forest transition-colors hover:bg-forest/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                {other.slotStartTime ?? "אימון נוסף"}
                <span className="text-xs font-normal text-muted-foreground">
                  {other.completed_at ? "הושלם" : `${other.exercises.length} תרגילים`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {session ? (
        <>
          <div className="flex items-center gap-3">
            <span className="text-xl font-extrabold text-forest tabular-nums">
              {loggedCount}
              <span className="text-sm font-medium text-muted-foreground">
                /{totalCount}
              </span>
            </span>
            <div
              role="progressbar"
              aria-valuenow={loggedCount}
              aria-valuemin={0}
              aria-valuemax={totalCount}
              className="h-2 flex-1 overflow-hidden rounded-full bg-chip"
            >
              <div
                className="h-full rounded-full bg-forest transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {isCompleted && (
            <CompletionCelebration
              exerciseCount={totalCount}
              totalSets={totalSets}
              totalWeightKg={totalWeight > 0 ? Math.round(totalWeight * 10) / 10 : null}
            />
          )}

          <div className="space-y-3">
            {groupByBlock(readBlocks(session.blocks), session.exercises).map((group) => (
              <WorkoutBlock
                key={group.letter || "plain"}
                group={group}
                canLog={canLog}
                pendingId={pendingId}
                onDone={markDone}
                onEdit={openLog}
              />
            ))}
          </div>

          {/* A workout finished with its summary has already told the coach. */}
          {isCompleted && !session.summary?.length && (
            <Button asChild variant="soft" size="tap" className="w-full">
              <Link
                href={`/dashboard/forms/post-workout?trainer=${session.built_by}&date=${session.session_date}`}
              >
                ספר למאמן איך היה
              </Link>
            </Button>
          )}

          {!isCompleted && canLog && (
            <div className="fixed inset-x-0 bottom-16 z-40 bg-gradient-to-t from-background via-background/95 to-transparent px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-6 md:static md:bg-none md:p-0">
              <Button
                variant="brand"
                size="tap"
                className="h-12 w-full text-base"
                onClick={() => {
                  setFinishingId(session.id);
                  window.scrollTo({ top: 0 });
                }}
                disabled={!allLogged}
              >
                <CheckCircle2 />
                {allLogged
                  ? "סיימתי את האימון"
                  : totalCount - loggedCount === 1
                    ? "נשאר תרגיל אחד"
                    : `נשארו ${totalCount - loggedCount} תרגילים`}
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card className="border-dashed border-forest/15 bg-transparent">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <CardIcon icon={Dumbbell} />
            <p className="text-muted-foreground">
              {weekStrip
                ? "אין אימון ביום הזה."
                : "אין אימון להיום. המאמן בונה את האימון ביום האימון. דברו איתו אם ציפיתם לאחד."}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Free-log: the scanned equipment is outside today's session. */}
      {equipmentId && equipmentExercises.length > 0 && canLog && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">רישום חופשי מהמכשיר שסרקת</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {equipmentExercises.map((exercise) => (
              <Button
                key={exercise.id}
                variant="soft"
                size="sm"
                className="rounded-full"
                onClick={() => openFreeLog(exercise)}
              >
                <Badge variant="secondary" className="me-2">
                  +
                </Badge>
                {exercise.name_he ?? exercise.name_en ?? "תרגיל"}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      {logTarget && (
        <LogExerciseDialog
          key={dialogInstance}
          open
          onOpenChange={(next) => !next && setLogTarget(null)}
          target={logTarget}
        />
      )}
    </div>
  );
}
