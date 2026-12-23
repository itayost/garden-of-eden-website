import { addDays } from "@/lib/utils/iso-date";
import type { PlanKind } from "@/types/plans";
import { ddmmyyyy, startSentence } from "./confirmation-copy";
import { planStart, resolvePlanQueue, type PlanStart, type QueuePlan, type QueueRow } from "./plan-queue";

const NEXT = "next";

/**
 * When a training Plan bought today would start for this Trainee: behind
 * every Plan already paid for, as fulfillment will place it. Which Plan is
 * bought does not matter, only what is ahead of it.
 */
export function nextPlanStart<P extends QueuePlan>(
  plans: readonly P[],
  rows: readonly QueueRow[],
  today: string,
): PlanStart {
  const bought: QueuePlan = {
    id: NEXT,
    kind: "subscription",
    status: "active",
    branchId: "",
    sessionsTotal: null,
    durationDays: 30,
    notBefore: today,
    fixedEndsOn: null,
    createdAt: "\uffff",
  };
  return planStart(resolvePlanQueue<QueuePlan>([...plans, bought], rows, today), NEXT, today) ?? { kind: "today" };
}

/** The ISO day an agreement names as the Plan's start; after a Card, the latest it can be. */
export function startDay(kind: PlanKind, start: PlanStart, today: string): string {
  // An Add-on stands outside the queue and runs from the day it is bought.
  if (kind === "addon" || start.kind === "today") return today;
  return start.kind === "on" ? start.date : start.latest;
}

export interface StartLine {
  /** Beside "תאריך תחילה". */
  value: string;
  /** Why it is not today; null when it is. */
  note: string | null;
}

/** The start as the parent reads it before signing. */
export function startLine(kind: PlanKind, start: PlanStart, today: string): StartLine {
  const day = startDay(kind, start, today);
  if (kind === "addon" || start.kind === "today") return { value: ddmmyyyy(day), note: null };
  if (start.kind === "after_card") return { value: `לכל המאוחר ב-${ddmmyyyy(day)}`, note: startSentence(start) };
  return {
    value: ddmmyyyy(day),
    note: `המסלול הנוכחי בתוקף עד ${ddmmyyyy(addDays(day, -1))}, והחדש מתחיל אחריו.`,
  };
}
