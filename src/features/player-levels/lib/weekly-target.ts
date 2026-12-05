/**
 * How many trainings make a full week, from the Plan that runs in it. Pure.
 *
 * A subscription or a term books under the weekly cap, so its full week is the
 * cap. A session card and a Trainee with no Plan in the app (an Arbox member)
 * have no weekly rhythm the app knows, so one training keeps the streak.
 */
import { WEEKLY_CAP, WEEKLY_CAP_KINDS } from "@/lib/schedule/booking-rules";
import type { PlanKind } from "@/types/plans";
import type { WeekOutcome } from "./streak";

export function weeklyTarget(runningKind: PlanKind | null): number {
  if (runningKind && WEEKLY_CAP_KINDS.includes(runningKind)) return WEEKLY_CAP;
  return 1;
}

/** Whether a week met its target, or was excused (a Freeze, or no training was held). */
export function weekOutcome(input: {
  trained: number;
  target: number;
  excused: boolean;
}): WeekOutcome {
  if (input.trained >= input.target) return "met";
  return input.excused ? "excused" : "missed";
}
