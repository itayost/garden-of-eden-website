import "server-only";

import { loadAbsentPlayers } from "@/features/absence/lib/load";
import type { BranchSignal } from "../rules/branch-signals";
import { absentPlayerSignals } from "../rules/absence";
import type { Db } from "./db";

/** Players of these branches (null: all) away two weeks with no call documented. */
export async function absentPlayers(db: Db, branchIds: readonly string[] | null): Promise<BranchSignal[]> {
  const { players } = await loadAbsentPlayers(db, branchIds);
  return absentPlayerSignals(players, branchIds);
}
