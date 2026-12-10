import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { readIntakeBrief } from "@/features/online-intake/lib/queries";
import { trainingWeekDates, type TeamDay, type WeekSessionLite } from "@/lib/schedule/training-week";

/** What the week strip shows beside the workouts: the team's usual week and the next game. */
export interface WeekContext {
  readonly teamWeek: readonly TeamDay[] | null;
  readonly game: { readonly date: string; readonly opponent: string } | null;
}

/**
 * One trainee's team week (from the intake answers, question 5, shared with
 * the doctor-hold read through readIntakeBrief()) and next game
 * (trainee_next_games), with the service role: the intake is service role
 * only. Callers check who may see the trainee first. A failed read is logged
 * and shows the strip without them, never an error.
 */
export async function loadWeekContext(traineeId: string): Promise<WeekContext> {
  const [intake, game] = await Promise.all([
    readIntakeBrief(traineeId),
    createAdminClient().from("trainee_next_games").select("game_date, opponent").eq("user_id", traineeId).maybeSingle(),
  ]);
  if (game.error) console.error("loadWeekContext game read failed:", game.error.message);
  const raw = intake !== "failed" ? intake?.team_week : null;
  return {
    teamWeek: Array.isArray(raw) && raw.length === 7 ? (raw as TeamDay[]) : null,
    game: game.data ? { date: game.data.game_date, opponent: game.data.opponent } : null,
  };
}

/**
 * The days and done marks of one trainee's sessions in the week of `day`,
 * for the coach's strip (the player's page reads its own week in full).
 * Service role, like the rest of this file: callers check scope first. A
 * failed read is logged and shows an empty week.
 */
export async function loadWeekSessions(traineeId: string, day: string): Promise<WeekSessionLite[]> {
  const week = trainingWeekDates(day);
  const { data, error } = await createAdminClient()
    .from("training_sessions")
    .select("session_date, completed_at")
    .eq("trainee_id", traineeId)
    .gte("session_date", week[0])
    .lte("session_date", week[6]);
  if (error) {
    console.error("loadWeekSessions failed:", error.message);
    return [];
  }
  return data ?? [];
}
