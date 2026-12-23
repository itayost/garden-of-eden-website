"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { ExerciseLines } from "@/components/admin/ExerciseLines";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { agoText } from "@/features/absence/lib/labels";
import { PastTrainingRow } from "@/features/player-page/components/TrainingRows";
import { wholeMonths } from "@/features/player-page/lib/months";
import {
  firstFullMonth,
  isUnchargedCancel,
  lastTrainedDay,
  trainingMonths,
  trainingStats,
  type ArboxState,
  type PastTraining,
} from "@/features/player-page/lib/trainings";
import { getSessionExercisesAction } from "@/lib/actions/training-sessions";
import type { RosterExercise } from "@/lib/schedule/roster-exercise";
import { cn } from "@/lib/utils";
import { daysBetween, shortDateIn } from "@/lib/utils/iso-date";

/** Rows the list opens with, and adds at each "חודשים קודמים"; always whole months. */
const ROWS_AT_ONCE = 15;

interface TrainingHistoryListProps {
  /** Newest first, at least one. */
  past: readonly PastTraining[];
  today: string;
  /** Null for a name typed into the calendar with no account. */
  traineeId: string | null;
  branchNames: Readonly<Record<string, string>>;
  arbox?: ArboxState;
}

/** What already happened: the counts, then every training by month. */
export function TrainingHistoryList({ past, today, traineeId, branchNames, arbox = "none" }: TrainingHistoryListProps) {
  const switchId = useId();
  const [hideCancels, setHideCancels] = useState(false);
  const [rows, setRows] = useState(ROWS_AT_ONCE);

  const months = useMemo(
    () => trainingMonths(hideCancels ? past.filter((t) => !isUnchargedCancel(t)) : past),
    [past, hideCancels],
  );
  const visible = wholeMonths(months, rows);
  /** The built session a row opens, or null. */
  const opens = (training: PastTraining) => (traineeId && training.kind !== "arbox" ? training.sessionId : null);
  // Rows that open end in an arrow, so where there are some the others keep its place.
  const hasArrows = past.some((t) => opens(t) !== null);
  const countsFrom = firstFullMonth(arbox, today);
  // Without Arbox an earlier day could pass for the last one.
  const lastDay = arbox === "failed" ? null : lastTrainedDay(past);
  const branchIds = new Set(past.flatMap((t) => (t.kind === "calendar" && t.entry.branch_id ? [t.entry.branch_id] : [])));
  const branchOf = (training: PastTraining) =>
    branchIds.size > 1 && training.kind === "calendar" && training.entry.branch_id
      ? branchNames[training.entry.branch_id]
      : undefined;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <dl className="flex flex-wrap gap-x-6 gap-y-1.5">
          {trainingStats(past).map((stat) => (
            <div key={stat.key} className="flex flex-row-reverse items-baseline gap-1.5">
              <dt className="text-[13.5px] text-muted-foreground">{stat.label}</dt>
              <dd className="font-[family-name:var(--font-bebas)] text-[30px] leading-none tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          {lastDay && (
            <p className="text-sm text-muted-foreground">
              האימון האחרון: {agoText(daysBetween(lastDay, today))}, {shortDateIn(lastDay, today)}
            </p>
          )}
          {past.some(isUnchargedCancel) && (
            <div className="flex min-h-11 items-center gap-2 lg:min-h-8">
              <Switch id={switchId} checked={hideCancels} onCheckedChange={setHideCancels} />
              <Label htmlFor={switchId} className="text-sm font-normal">
                להסתיר ביטולים שלא נספרו
              </Label>
            </div>
          )}
        </div>
      </div>

      {visible.map((month) => (
        <section key={month.key}>
          <div className="flex items-center justify-between gap-3 border-b border-forest/10 pb-1.5">
            <h3 className="text-[14.5px] font-bold">{month.label}</h3>
            {countsFrom !== null && month.key >= countsFrom && month.trained > 0 && (
              <span className="text-[13px] text-muted-foreground">
                {month.trained === 1 ? "אימון אחד" : `${month.trained} אימונים`}
              </span>
            )}
          </div>
          <ul className="divide-y divide-forest/10">
            {month.items.map((training) => {
              const sessionId = opens(training);
              const branch = branchOf(training);
              return (
                <li key={training.id}>
                  {traineeId && sessionId ? (
                    <OpenableRow training={training} branch={branch} traineeId={traineeId} sessionId={sessionId} />
                  ) : (
                    <PastTrainingRow
                      training={training}
                      branch={branch}
                      end={hasArrows && <span aria-hidden className="size-4 shrink-0" />}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {visible.length < months.length && (
        <Button variant="outline" className="h-11 w-full lg:h-10" onClick={() => setRows((n) => n + ROWS_AT_ONCE)}>
          חודשים קודמים
        </Button>
      )}
      {arbox === "read" && past.some((t) => t.kind === "arbox") && visible.length === months.length && (
        <p className="text-sm text-muted-foreground">כניסות ישנות יותר נמצאות ב-Arbox</p>
      )}
    </div>
  );
}

type Exercises = { state: "loading" } | { state: "ready"; exercises: RosterExercise[] } | { state: "error"; error: string };

/** A training with a built session: a tap opens its exercises, read the first time. */
function OpenableRow({
  training,
  branch,
  traineeId,
  sessionId,
}: {
  training: PastTraining;
  branch?: string;
  traineeId: string;
  sessionId: string;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<Exercises | null>(null);

  const load = async () => {
    setResult({ state: "loading" });
    try {
      const answer = await getSessionExercisesAction(traineeId, sessionId);
      setResult("error" in answer ? { state: "error", error: answer.error } : { state: "ready", exercises: answer.data });
    } catch (error) {
      console.error("Session exercises failed:", error);
      setResult({ state: "error", error: "שגיאה בטעינת התרגילים" });
    }
  };

  const toggle = () => {
    // Opening again after a failure tries again.
    if (!open && (result === null || result.state === "error")) void load();
    setOpen(!open);
  };

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className="block w-full rounded-lg outline-none transition-colors hover:bg-chip/50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <PastTrainingRow
          training={training}
          branch={branch}
          end={
            <ChevronDown
              aria-hidden
              className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
            />
          }
        />
      </button>
      <div id={panelId} hidden={!open} className="mb-3 rounded-xl bg-chip px-3.5 py-3 lg:ms-[66px]">
        {result?.state === "ready" ? (
          <ExerciseLines exercises={result.exercises} />
        ) : result?.state === "error" ? (
          <p role="alert" className="text-sm text-destructive">{result.error}</p>
        ) : (
          <p className="text-sm text-muted-foreground">טוען...</p>
        )}
      </div>
    </>
  );
}
