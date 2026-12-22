import { daysBetween } from "@/lib/utils/iso-date";
import type { PlanStatus } from "@/types/plans";
import { addonEntry, ENDING_SOON_DAYS, type PlanInQueue, type QueuePlan } from "./plan-queue";

export interface OnlinePlan<P extends QueuePlan> {
  shown: PlanInQueue<P>;
  status: PlanStatus;
  /** The last day of the last online Plan. */
  endsOn: string;
  /** Running today or still to come. */
  live: boolean;
}

/**
 * The online Plan to name for a Trainee. It is an Add-on of an online branch,
 * so the Plan queue leaves it out and a Trainee who trains only online has
 * nothing there. The one running today, else the next, else the last that
 * ended; null when they never had one.
 */
export function onlinePlanOf<P extends QueuePlan>(
  plans: readonly P[],
  onlineBranchIds: ReadonlySet<string>,
  today: string,
): OnlinePlan<P> | null {
  const entries = plans
    .filter((plan) => plan.kind === "addon" && onlineBranchIds.has(plan.branchId))
    // Never sold, or cancelled before cancellations kept their last day.
    .filter((plan) => plan.status !== "voided" && !(plan.status === "cancelled" && !plan.endedOn))
    .map(addonEntry)
    .filter((entry) => entry.startsOn <= entry.endsOn)
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.endsOn.localeCompare(b.endsOn));
  const ahead = entries.filter((entry) => entry.endsOn >= today);
  const shown = ahead[0] ?? entries.at(-1);
  const last = ahead.at(-1) ?? shown;
  if (!shown || !last) return null;

  const status: PlanStatus =
    last.plan.status === "cancelled"
      ? "cancelled"
      : ahead.length === 0
        ? "expired"
        : daysBetween(today, last.endsOn) <= ENDING_SOON_DAYS
          ? "ending_soon"
          : "active";
  return { shown, status, endsOn: last.endsOn, live: ahead.length > 0 };
}
