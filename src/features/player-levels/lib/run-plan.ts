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
import { tallyWeek, targetForWeek, trainingsInWeek, weekEndOf, type TraineeWeeks } from "./week-tally";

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

/** A week nobody trained in is a closure, excused for everyone. */
function academyOpen(input: RunInput, week: string): boolean {
  return input.traineeIds.some((id) => {
    const own = input.weeksOf(id);
    return trainingsInWeek(own.roster, own.arboxDates, week) > 0;
  });
}

export function planLevelRun(input: RunInput): RunPlan {
  const open = new Map(input.weeks.map((week) => [week, academyOpen(input, week)]));
  const perTrainee = input.traineeIds.map((id) => {
    const own = input.weeksOf(id);
    const stored = input.statuses.get(id);
    let streak = stored?.streak_weeks ?? 0;
    let through = stored?.through_week ?? null;
    const rows: PointsRow[] = [];
    for (const week of input.weeks) {
      if (through !== null && through >= week) continue;
      const scored = scoreWeek(streak, tallyWeek(own, week, open.get(week) ?? true));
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
    statuses: perTrainee.map((t) => t.status),
    weeks: input.weeks.map((week) => ({
      week_start: week,
      trainees: input.traineeIds.length,
      rows_written: points.filter((p) => p.source === weekSource(week)).length,
    })),
  };
}
