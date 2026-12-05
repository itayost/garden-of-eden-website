/**
 * The level card's data for one Trainee: the ledger total, the stored streak
 * and last night's week in progress, plus this week's Roster read live, so a
 * training booked and held today shows before the night's job. Reads only.
 * Service role: the level tables have no browser grants; the caller passes
 * the id of a Trainee it already checked.
 *
 * Three answers: `ready` with the card; `not_started` before the first week
 * that earns points, so the card never promises points the job will not give;
 * `failed` on a read error or a bad argument, which the card shows as a
 * loading problem with a retry, never as a level of 0.
 */
import "server-only";

import { loadRosterAttendance } from "@/lib/attendance/roster";
import type { IsraelNow } from "@/lib/schedule/booking-rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { readAllPages } from "@/lib/supabase/in-chunks";
import { isValidUUID } from "@/lib/validations/common";
import { isIsraelNow } from "../inputs";
import { levelCardView, type LevelCardView } from "../level-card";
import { POINTS_FROM_WEEK } from "../week-points";
import { startedBy, trainingsInWeek, weekStartOf } from "../week-tally";
import { pointsTable, statusTable, type LevelStatusRow } from "./tables";

export type OwnLevel = { kind: "ready"; view: LevelCardView } | { kind: "not_started" } | { kind: "failed" };

export async function loadOwnLevel(traineeId: string, now: IsraelNow): Promise<OwnLevel> {
  if (!isValidUUID(traineeId) || !isIsraelNow(now)) {
    console.error("[player-levels] level card asked with a bad trainee id or time");
    return { kind: "failed" };
  }
  const today = now.date;
  const week = weekStartOf(today);
  if (week < POINTS_FROM_WEEK) return { kind: "not_started" };
  try {
    const db = createAdminClient();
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
    const view = levelCardView({
      totalPoints: points.data.reduce((sum, row) => sum + row.points, 0),
      streakWeeks: status.data?.streak_weeks ?? 0,
      weekTrained: trainingsInWeek(
        (roster.get(traineeId) ?? []).filter((row) => startedBy(row, now)),
        current?.week_arbox_dates ?? [],
        week,
      ),
      // Before the night counts a new week, last week's target is the best guess.
      weekTarget: current?.week_target ?? status.data?.week_target ?? 1,
    });
    return { kind: "ready", view };
  } catch (error) {
    console.error("[player-levels] level card read failed:", error instanceof Error ? error.message : error);
    return { kind: "failed" };
  }
}
