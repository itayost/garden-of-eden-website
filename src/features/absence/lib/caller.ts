import "server-only";

import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { israelToday } from "@/lib/utils/tasks";
import { loadAbsentPlayers, loadRecentIndex } from "./load";
import { inBranches, type AbsentPlayer } from "./rules";

/** What the retention page shows from the last-training index, inside the caller's branches. */
export interface CallerAbsence {
  readonly players: readonly AbsentPlayer[];
  /** Last training day by trainee profile id; a trainee missing here did not train in the window. */
  readonly lastTrained: Readonly<Record<string, string>>;
  readonly arboxFailed: boolean;
  /** The Israel day the page was read on, so the client counts days the way the server did. */
  readonly today: string;
}

export type CallerAbsenceResult = { success: true; data: CallerAbsence } | { success: false; error: string };

/**
 * The absent players and every last training the caller may see: an admin
 * all, a trainer the trainees of their branches, by the branch scope the
 * staff board uses.
 */
export async function loadAbsenceForCaller(): Promise<CallerAbsenceResult> {
  const { error } = await verifyAdminOrTrainer();
  if (error) return { success: false, error };
  try {
    const [scopeResult, index] = await Promise.all([getBranchScopeAction(), loadRecentIndex()]);
    if ("error" in scopeResult) return { success: false, error: "לא הצלחנו לטעון את הסניפים שלך" };
    const { scope } = scopeResult.data;
    const branchIds = scope.kind === "all" ? null : [...scope.ids];
    const players = await loadAbsentPlayers(createAdminClient(), index, branchIds);
    return {
      success: true,
      data: {
        players,
        lastTrained: Object.fromEntries(
          index.trainees.filter((t) => inBranches(t, branchIds)).map((t) => [t.profileId, t.lastTrainedOn]),
        ),
        arboxFailed: index.arboxFailed,
        today: israelToday(),
      },
    };
  } catch (err) {
    console.error("[absence] load for caller failed:", err);
    return { success: false, error: "לא הצלחנו לטעון את נתוני הנוכחות" };
  }
}
