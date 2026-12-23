import "server-only";

import { readBranchIdsByProfile } from "@/features/branches/lib/memberships";
import { isInBranchScope, type BranchScope } from "@/lib/branches/branch-scope";
import { createAdminClient } from "@/lib/supabase/admin";
import { readAllPages } from "@/lib/supabase/in-chunks";
import type { UpcomingGame } from "./upcoming";

/**
 * The games trainees said they play, from today on, for the players the
 * caller's branches cover. Read with the service role, since memberships are
 * readable only that way; the page runs the staff check first. A failed read
 * throws: the error page, never an empty list.
 */
export async function loadUpcomingGames(scope: BranchScope, today: string): Promise<UpcomingGame[]> {
  const db = createAdminClient();
  const { data, error } = await readAllPages(() =>
    db
      .from("trainee_next_games")
      .select("id, user_id, game_date, opponent, profile:profiles!inner(full_name)")
      .is("profile.deleted_at", null)
      .gte("game_date", today)
      .order("game_date")
      .order("id"),
  );
  if (error) throw new Error(`loadUpcomingGames: ${error.message}`);
  const rows = data ?? [];
  const memberships = await readBranchIdsByProfile(db, [...new Set(rows.map((row) => row.user_id))]);
  if (memberships.error) throw new Error(`loadUpcomingGames branches: ${memberships.error.message}`);
  return rows
    .map((row) => ({
      id: row.id,
      traineeId: row.user_id,
      name: row.profile?.full_name?.trim() || "שחקן ללא שם",
      date: row.game_date,
      opponent: row.opponent,
      branchIds: memberships.data.get(row.user_id) ?? [],
    }))
    .filter((game) => isInBranchScope(scope, game.branchIds));
}
