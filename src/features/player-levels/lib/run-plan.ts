/**
 * What one run of the nightly level job writes, from what it read. Pure.
 *
 * Finished weeks are scored oldest first, each from the streak the Trainee
 * had after the week before. A Trainee already counted through a week (a
 * rerun after a crash between the writes) is skipped for it, so the streak is
 * never moved twice. Every Trainee's status also gets last night's view of
 * the week in progress.
 */
import type { LevelStatusRow, PointsRow } from "./types";
import { scoreWeek, weekSource, worthRecording } from "./week-points";
import { inWeek, tallyWeek, targetForWeek, trainingsInWeek, weekEndOf, type TraineeWeeks } from "./week-tally";

export interface RunInput {
  /** Finished weeks still to count, oldest first. */
  weeks: readonly string[];
  /** The week in progress. */
  currentWeek: string;
  traineeIds: readonly string[];
  statuses: ReadonlyMap<string, LevelStatusRow>;
  weeksOf: (traineeId: string) => TraineeWeeks;
}

export interface WeekSummary {
  week_start: string;
  trainees: number;
  rows_written: number;
}

export interface RunPlan {
  points: PointsRow[];
  statuses: LevelStatusRow[];
  weeks: WeekSummary[];
}

interface WeekOpen {
  /** Somebody came to a calendar training or Arbox shows their entrance. */
  anyone: boolean;
  /** Arbox shows somebody's entrance. */
  arbox: boolean;
  /** The branches somebody of theirs trained at. */
  branches: ReadonlySet<string>;
}

function weekOpen(all: readonly TraineeWeeks[], week: string): WeekOpen {
  const trained = all.filter((own) => trainingsInWeek(own.roster, own.arboxDates, week) > 0);
  return {
    anyone: trained.length > 0,
    arbox: all.some((own) => own.arboxDates.some((date) => inWeek(date, week))),
    branches: new Set(trained.flatMap((own) => own.branchIds)),
  };
}

/**
 * A week nobody at the Trainee's branches trained in is a closure there (a
 * Trainee with no branch goes by the whole academy). A week with no Arbox
 * entrance at all is excused for an Arbox member too: it is a closure there,
 * or an Arbox answer that came back empty, and neither should cost a streak.
 * A week the Trainee met stays met either way.
 */
function openFor(open: WeekOpen, own: TraineeWeeks): boolean {
  if (own.arboxLinked && !open.arbox) return false;
  if (own.branchIds.length > 0) return own.branchIds.some((id) => open.branches.has(id));
  return open.anyone;
}

function statusChanged(stored: LevelStatusRow | undefined, next: LevelStatusRow): boolean {
  return (
    !stored ||
    stored.streak_weeks !== next.streak_weeks ||
    stored.through_week !== next.through_week ||
    stored.week_start !== next.week_start ||
    stored.week_target !== next.week_target ||
    stored.week_arbox_dates.join() !== next.week_arbox_dates.join()
  );
}

export function planLevelRun(input: RunInput): RunPlan {
  const owns = input.traineeIds.map((id) => [id, input.weeksOf(id)] as const);
  const all = owns.map(([, own]) => own);
  const open = new Map(input.weeks.map((week) => [week, weekOpen(all, week)]));
  const perTrainee = owns.map(([id, own]) => {
    const stored = input.statuses.get(id);
    let streak = stored?.streak_weeks ?? 0;
    let through = stored?.through_week ?? null;
    const rows: PointsRow[] = [];
    for (const week of input.weeks) {
      if (through !== null && through >= week) continue;
      const isOpen = openFor(open.get(week)!, own);
      const scored = scoreWeek(streak, tallyWeek(own, week, isOpen));
      if (worthRecording(scored)) {
        rows.push({
          trainee_id: id,
          kind: "training",
          source: weekSource(week),
          points: scored.points,
          earned_on: weekEndOf(week),
          detail: {
            trained: scored.trained,
            target: scored.target,
            outcome: scored.outcome,
            multiplier: scored.multiplier,
            streak_before: scored.streakBefore,
            streak_after: scored.streakAfter,
          },
        });
      }
      streak = scored.streakAfter;
      through = week;
    }
    const status: LevelStatusRow = {
      trainee_id: id,
      streak_weeks: streak,
      through_week: through,
      week_start: input.currentWeek,
      week_target: targetForWeek(own.plans, input.currentWeek),
      week_arbox_dates: [...new Set(own.arboxDates.filter((d) => d >= input.currentWeek))].sort(),
    };
    return { rows, status };
  });
  const points = perTrainee.flatMap((t) => t.rows);
  return {
    points,
    // Most nights count no week: only a status that moved is written again.
    statuses: perTrainee.map((t) => t.status).filter((status) => statusChanged(input.statuses.get(status.trainee_id), status)),
    weeks: input.weeks.map((week) => ({
      week_start: week,
      trainees: input.traineeIds.length,
      rows_written: points.filter((p) => p.source === weekSource(week)).length,
    })),
  };
}
