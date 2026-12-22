import type { PlanHistoryRow, PlanHistoryState } from "@/lib/plans/plan-history";
import { shortDateYear } from "@/lib/utils/iso-date";

/** What the plans tab reads off a Plan's row, whatever the Plan type. */
export type PlanRow = Pick<PlanHistoryRow, "state" | "startsOn" | "endsOn" | "sessionsLeft" | "used" | "turnOn"> & {
  plan: { id: string; sessionsTotal: number | null; notBefore: string; endedOn?: string | null };
};

export interface PlanGroups<R> {
  /** Waiting behind the plan the page names, in the order they will start; then those that will never start. */
  next: R[];
  /** Add-ons not over yet: they run beside the queue. */
  addons: R[];
  /** Newest first. */
  past: R[];
}

/** Every Plan but the one the page's card already shows, by where it stands. */
export function planGroups<R extends PlanRow>(rows: readonly R[], shownId: string | null, today: string): PlanGroups<R> {
  const others = rows.filter((r) => r.plan.id !== shownId);
  const open = (r: R) => r.endsOn >= today;
  const isNext = (r: R) => r.state === "current" || r.state === "queued" || (r.state === "never_runs" && open(r));
  const isAddon = (r: R) => r.state === "addon" && open(r);
  return {
    next: others.filter(isNext),
    addons: others.filter(isAddon),
    past: others.filter((r) => !isNext(r) && !isAddon(r)),
  };
}

/** Why a waiting Plan has not started, and what to do about one that never will; null when there is nothing to say. */
export function waitingReason(row: PlanRow, ahead: PlanHistoryState | null): string | null {
  if (row.state === "never_runs" && row.turnOn !== null) {
    return `התוקף שלו נגמר לפני שיגיע תורו (${shortDateYear(row.turnOn)}). כדי שיופעל צריך לשנות לו את התוקף.`;
  }
  if (row.state !== "queued") return null;
  if (row.startsOn === row.plan.notBefore) return "מתחיל בתאריך שנקבע לו";
  return ahead === "current" ? "מתחיל כשהמסלול הנוכחי מסתיים" : "מתחיל כשהמסלול שלפניו מסתיים";
}

const sessions = (n: number) => (n === 1 ? "אימון אחד" : `${n} אימונים`);

/** How much of a Plan was used, in words; null for a Plan outside the queue. */
export function planUse({ state, plan, used, sessionsLeft }: PlanRow): string | null {
  if (used === null) return null;
  const total = plan.sessionsTotal;
  if (state === "queued" || state === "never_runs") {
    if (total === null) return null;
    const booked = sessionsLeft === null ? 0 : total - sessionsLeft;
    return booked > 0 ? `${sessions(total)}, ${booked === 1 ? "אחד שמור" : `${booked} שמורים`} ביומן` : sessions(total);
  }
  if (total === null) return used === 0 ? "לא היה אף אימון" : used === 1 ? "היה אימון אחד" : `היו ${used} אימונים`;
  const lost = total - used;
  const usedText = used === 0 ? `לא נוצל אף אימון מתוך ${total}` : `נוצלו ${used} מתוך ${total}`;
  // A Card that simply ran past its end lost what was left; the other endings settle it their own way.
  return state === "ended" && used > 0 && lost > 0 ? `${usedText}, ${lost === 1 ? "אחד פג" : `${lost} פגו`}` : usedText;
}

export type PlanRowAction = "adjust" | "extend" | "void";

/** The corrections a manager may make on a Plan's row. Those the server always refuses are left out. */
export function planRowActions({ state, plan, used, sessionsLeft }: PlanRow): PlanRowAction[] {
  const adjust = sessionsLeft !== null && (state === "current" || state === "queued");
  const canVoid = state !== "voided" && !plan.endedOn && (used ?? 0) === 0;
  return [
    ...(state === "never_runs" ? (["extend"] as const) : []),
    ...(adjust ? (["adjust"] as const) : []),
    ...(canVoid ? (["void"] as const) : []),
  ];
}
