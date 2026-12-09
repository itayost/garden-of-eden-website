import { shortDate } from "@/lib/utils/iso-date";
import type { AbsentPlayer } from "@/features/absence/lib/rules";
import type { BranchSignal } from "./branch-signals";

/** Where staff call and document: the retention page's "לא מגיעים" tab, searched for the player. */
export const absentPlayerHref = (name: string) => `/admin/retention?tab=absent&q=${encodeURIComponent(name)}`;

/**
 * The absence alert as a branch signal: every absent player nobody called
 * yet, under each branch they belong to. A player with no branch shows only
 * in an admin's read, under no column. Pure.
 */
export function absentPlayerSignals(players: readonly AbsentPlayer[], branchIds: readonly string[] | null): BranchSignal[] {
  const byBranch = new Map<string, BranchSignal["entries"][number][]>();
  for (const player of players) {
    if (player.calledOn !== null) continue;
    for (const branchId of player.branchIds) {
      if (branchIds !== null && !branchIds.includes(branchId)) continue;
      const entry = {
        id: player.profileId,
        label: player.name,
        detail: `לא הגיע ${player.daysAway} ימים, אימון אחרון ב-${shortDate(player.lastTrainedOn)}`,
        href: absentPlayerHref(player.name),
        date: player.lastTrainedOn,
      };
      byBranch.set(branchId, [...(byBranch.get(branchId) ?? []), entry]);
    }
  }
  return [...byBranch].map(([branchId, entries]) => ({ key: "absent_players", branchId, entries }));
}
