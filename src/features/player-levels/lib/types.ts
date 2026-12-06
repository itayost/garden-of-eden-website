/** The rows of the level tables, as plain shapes for the pure rules. */

export type PointsKind = "training" | "goal" | "all_goals" | "personal_best" | "mission" | "all_missions";

export interface PointsRow {
  trainee_id: string;
  kind: PointsKind;
  source: string;
  points: number;
  earned_on: string;
  detail: Record<string, unknown>;
}

export interface LevelStatusRow {
  trainee_id: string;
  streak_weeks: number;
  through_week: string | null;
  week_start: string | null;
  week_target: number;
  week_arbox_dates: string[];
}
