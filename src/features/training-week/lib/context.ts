import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { readAllPages } from "@/lib/supabase/in-chunks";
import { groupBy } from "@/lib/utils/collections";
import { readIntakeBrief } from "@/features/online-intake/lib/queries";
import {
  trainingWeekDates,
  weekTally,
  type TeamDay,
  type WeekSessionLite,
  type WeekTally,
} from "@/lib/schedule/training-week";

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
 * for the week strip. The player's strip shows every session of the week;
 * the coach's builder opens only online workouts (isOnlineWorkout: slotless
 * sessions), so its strip passes `onlineOnly` and agrees with copy-week, the
 * users list and the staff tasks. Service role, like the rest of this file:
 * callers check scope first. A failed read is logged and shows an empty week.
 */
export async function loadWeekSessions(
  traineeId: string,
  day: string,
  { onlineOnly = false }: { onlineOnly?: boolean } = {},
): Promise<WeekSessionLite[]> {
  const week = trainingWeekDates(day);
  const query = createAdminClient()
    .from("training_sessions")
    .select("session_date, completed_at")
    .eq("trainee_id", traineeId)
    .gte("session_date", week[0])
    .lte("session_date", week[6]);
  const { data, error } = await (onlineOnly ? query.is("slot_id", null) : query);
  if (error) {
    console.error("loadWeekSessions failed:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * This week's built and done online workouts (isOnlineWorkout: slotless
 * sessions), by trainee, for the users list's "השבוע" column (online track,
 * stage 4). One read of the whole academy's week: online workouts are few,
 * and the page keeps only the trainees it lists. Service role: the page is
 * staff only. A failed read is logged and answers null, so the column shows
 * a dash rather than "לא נבנה".
 */
export async function loadWeekTallies(day: string): Promise<Map<string, WeekTally> | null> {
  const week = trainingWeekDates(day);
  const { data, error } = await readAllPages(() =>
    createAdminClient()
      .from("training_sessions")
      .select("trainee_id, session_date, completed_at")
      .gte("session_date", week[0])
      .lte("session_date", week[6])
      .is("slot_id", null)
      .order("id"),
  );
  if (error) {
    console.error("loadWeekTallies failed:", error.message);
    return null;
  }
  return new Map([...groupBy(data, (row) => row.trainee_id)].map(([id, rows]) => [id, weekTally(rows)]));
}
