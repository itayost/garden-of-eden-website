/**
 * The queue's scope rule for one report, shared by the queue page and the
 * story preview: the row's branches and the Trainee's current branches must
 * both be in the caller's scope (the rule every action checks again).
 */
import "server-only";

import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { isInBranchScope, type BranchScope } from "@/lib/branches/branch-scope";

export async function reportInScope(
  scope: BranchScope,
  report: { branchIds: readonly string[]; traineeId: string },
): Promise<boolean> {
  if (!isInBranchScope(scope, [...report.branchIds])) return false;
  return (await assertTraineeInScope(report.traineeId)) === null;
}
