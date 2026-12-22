import type { PlanQueue, QueuePlan } from "./plan-queue";

/** What history needs beyond the terms: the dates last stored for the Plan. */
type HistoryPlan = QueuePlan & { starts_on: string; ends_on: string };

export type PlanHistoryState =
  | "current"
  | "queued"
  | "ended"
  | "ended_early"
  | "never_runs"
  | "cancelled"
  | "voided"
  | "addon";

export interface PlanHistoryRow<P extends HistoryPlan = HistoryPlan> {
  plan: P;
  state: PlanHistoryState;
  startsOn: string;
  endsOn: string;
  /** Null for a Plan sold by time, and for Plans outside the queue. */
  sessionsLeft: number | null;
  /** Sessions that took place on it; null for Plans outside the queue. */
  used: number | null;
  /** When the queue would have reached a Plan that never runs; null for the rest. */
  turnOn: string | null;
}


/**
 * Every Plan a Trainee holds, for staff: the Current plan, the queued ones in
 * the order they will start, any that will never run (staff must act on
 * those), then everything else, newest first. A Plan the queue does not date
 * (cancelled, or an Add-on) shows the dates last stored for it.
 */
export function planHistory<P extends HistoryPlan>(plans: readonly P[], queue: PlanQueue<P>): PlanHistoryRow<P>[] {
  const ahead = queue.ahead.map((e) => ({
    plan: e.plan,
    // A Plan cancelled today still runs until tonight; it reads as cancelled.
    state: (e.plan.status === "cancelled" ? "cancelled" : e === queue.current ? "current" : "queued") as PlanHistoryState,
    startsOn: e.startsOn,
    endsOn: e.endsOn,
    sessionsLeft: e.sessionsLeft,
    used: e.used,
    turnOn: null,
  }));
  const aheadIds = new Set(ahead.map((r) => r.plan.id));

  const behind = queue.plans.filter((e) => !aheadIds.has(e.plan.id));
  // A Cancellation ended these; one cancelled before it started shows the
  // dates it was stored with, since the queue never ran it.
  const cancelledInQueue = behind
    .filter((e) => e.plan.status === "cancelled")
    .map((e) => ({
      plan: e.plan,
      state: "cancelled" as PlanHistoryState,
      startsOn: e.startsOn <= e.endsOn ? e.startsOn : e.plan.starts_on,
      endsOn: e.startsOn <= e.endsOn ? e.endsOn : e.plan.ends_on,
      sessionsLeft: null,
      used: e.used,
      turnOn: null,
    }));
  const notCancelled = behind.filter((e) => e.plan.status !== "cancelled");
  // Queued past its own end: shown with the window it was sold for.
  // A Plan ended early on the day it started has no days, but it did end early.
  const neverRuns = notCancelled
    .filter((e) => e.startsOn > e.endsOn && !e.plan.endedOn)
    .map((e) => ({
      plan: e.plan,
      state: "never_runs" as PlanHistoryState,
      startsOn: e.plan.notBefore,
      endsOn: e.endsOn,
      sessionsLeft: null,
      used: 0,
      turnOn: e.startsOn,
    }));
  const ended = notCancelled
    .filter((e) => e.startsOn <= e.endsOn || Boolean(e.plan.endedOn))
    .map((e) => ({
      plan: e.plan,
      state: (e.plan.endedOn ? "ended_early" : "ended") as PlanHistoryState,
      startsOn: e.startsOn,
      endsOn: e.endsOn,
      sessionsLeft: null,
      used: e.used,
      turnOn: null,
    }));
  const queuedIds = new Set(queue.plans.map((e) => e.plan.id));
  const outside = plans
    .filter((p) => !queuedIds.has(p.id))
    .map((p) => ({
      plan: p,
      state: (p.status === "active" ? "addon" : p.status) as PlanHistoryState,
      startsOn: p.starts_on,
      endsOn: p.ends_on,
      sessionsLeft: null,
      used: null,
      turnOn: null,
    }));

  const past = [...ended, ...cancelledInQueue, ...outside].sort((a, b) => b.startsOn.localeCompare(a.startsOn));
  return [...ahead, ...neverRuns, ...past];
}
