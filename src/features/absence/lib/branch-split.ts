import type { BranchOption } from "@/types/branches";
import { inBranches } from "./rules";

/**
 * Splitting the "לא מגיעים" list by branch (owner request 2026-12-16: staff
 * must see whether a player belongs to קריית אתא or חיפה). A player in two
 * branches is counted under both. Pure.
 */

/** The branch filter's value for every branch. */
export const ALL_BRANCHES = "all";

export interface AbsentBranchCount {
  readonly id: string;
  readonly name: string;
  readonly count: number;
}

/** The branches holding any of these players, in the order given, with how many each holds. */
export function absentBranchCounts(
  players: readonly { readonly branchIds: readonly string[] }[],
  branches: readonly BranchOption[],
): AbsentBranchCount[] {
  return branches
    .map((branch) => ({
      id: branch.id,
      name: branch.nameHe,
      count: players.filter((p) => p.branchIds.includes(branch.id)).length,
    }))
    .filter((branch) => branch.count > 0);
}

/** Whether a player is in the picked branch; ALL_BRANCHES keeps everyone. */
export function inPickedBranch(player: { readonly branchIds: readonly string[] }, picked: string): boolean {
  return picked === ALL_BRANCHES || inBranches(player, [picked]);
}

/** The picked branch when it is still one of the options, else ALL_BRANCHES. */
export function settledBranch(picked: string, options: readonly AbsentBranchCount[]): string {
  return options.some((o) => o.id === picked) ? picked : ALL_BRANCHES;
}
