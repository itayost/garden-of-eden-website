/**
 * The level card's data for one Trainee: the ledger total, the stored streak
 * and last night's week in progress, plus this week's Roster read live, so a
 * training booked and held today shows before the night's job. Reads only.
 * Service role: the level tables have no browser grants; the caller passes
 * the id of a Trainee it already checked.
 */
import "server-only";

import { loadRosterAttendance } from "@/lib/attendance/roster";
import { createAdminClient } from "@/lib/supabase/admin";
import { readAllPages } from "@/lib/supabase/in-chunks";
import { levelCardView, type LevelCardView } from "../level-card";
import { trainingsInWeek, weekStartOf } from "../week-tally";
import { pointsTable, statusTable, type LevelStatusRow } from "./tables";

export async function loadOwnLevel(traineeId: string, today: string): Promise<LevelCardView | null> {
  const db = createAdminClient();
  const week = weekStartOf(today);
  try {
    const [points, status, roster] = await Promise.all([
      readAllPages<{ points: number }>(() =>
        pointsTable(db).select("points, id").eq("trainee_id", traineeId).order("id"),
      ),
      statusTable(db).select("*").eq("trainee_id", traineeId).maybeSingle() as Promise<{
        data: LevelStatusRow | null;
        error: { message: string } | null;
      }>,
      loadRosterAttendance(db, [traineeId], week, today),
    ]);
    if (points.error) throw new Error(points.error.message);
    if (status.error) throw new Error(status.error.message);
    const current = status.data?.week_start === week ? status.data : null;
    return levelCardView({
      totalPoints: points.data.reduce((sum, row) => sum + row.points, 0),
      streakWeeks: status.data?.streak_weeks ?? 0,
      weekTrained: trainingsInWeek(roster.get(traineeId) ?? [], current?.week_arbox_dates ?? [], week),
      weekTarget: current?.week_target ?? 1,
    });
  } catch (error) {
    console.error("[player-levels] level card read failed:", error instanceof Error ? error.message : error);
    return null;
  }
}
