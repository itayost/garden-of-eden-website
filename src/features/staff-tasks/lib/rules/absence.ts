import { groupBy } from "@/lib/utils/collections";
import { shortDate } from "@/lib/utils/iso-date";
import { ABSENT_SEARCH_PARAM, type AbsentPlayer } from "@/features/absence/lib/rules";
import type { BranchSignal } from "./branch-signals";

/** Where staff call and document: the retention page's "לא מגיעים" tab, searched for the player. */
export const absentPlayerHref = (name: string) =>
  `/admin/retention?tab=absent&${ABSENT_SEARCH_PARAM}=${encodeURIComponent(name)}`;

/**
 * The absence alert as a branch signal: every absent player nobody called
 * yet, under each branch they belong to. The players come already narrowed
 * to the reader's branches. Pure.
 */
export function absentPlayerSignals(players: readonly AbsentPlayer[]): BranchSignal[] {
  const rows = players
    .filter((player) => player.calledOn === null)
    .flatMap((player) =>
      player.branchIds.map((branchId) => ({
        branchId,
        entry: {
          id: player.profileId,
          label: player.name,
          detail: `לא הגיע ${player.daysAway} ימים, אימון אחרון ב-${shortDate(player.lastTrainedOn)}`,
          href: absentPlayerHref(player.name),
          date: player.lastTrainedOn,
        },
      })),
    );
  return [...groupBy(rows, (row) => row.branchId)].map(([branchId, group]) => ({
    key: "absent_players",
    branchId,
    entries: group.map((row) => row.entry),
  }));
}
