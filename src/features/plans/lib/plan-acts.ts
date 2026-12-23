import { formatDate } from "@/lib/utils/date";
import type { PlanActsRow } from "./plan-list";

export type PlanActKey = "extend" | "adjust" | "freeze" | "thaw" | "early_end" | "cancel" | "void";

export interface PlanAct {
  key: PlanActKey;
  title: string;
  /** What the act does, in one line. */
  hint: string;
  /** It ends or undoes the sale. */
  destructive: boolean;
}

export const openFreezeOf = ({ plan }: Pick<PlanActsRow, "plan">) => plan.freezes?.find((f) => f.endsOn === null) ?? null;

/** What a manager may do with a Plan now, in the order the screens list it. */
export function planActs(row: Pick<PlanActsRow, "plan">): PlanAct[] {
  const { plan } = row;
  const openFreeze = openFreezeOf(row);
  // A new end date and an Adjustment only on a Plan still running.
  const live = plan.status === "active" && !plan.ended_on;
  // An Add-on runs outside the queue: nothing waits behind it, and a Freeze moves only a queued Plan.
  const inQueue = plan.kind !== "addon";
  const canVoid = plan.status !== "voided" && !plan.ended_on;

  const change = (key: PlanActKey, title: string, hint: string): PlanAct => ({ key, title, hint, destructive: false });
  const undo = (key: PlanActKey, title: string, hint: string): PlanAct => ({ key, title, hint, destructive: true });
  return [
    ...(live && openFreeze?.id ? [change("thaw", "סיום ההקפאה", `מוקפא מ-${formatDate(openFreeze.startsOn)}, בלי תאריך סיום`)] : []),
    ...(live ? [change("extend", "שינוי תוקף", "תאריך סיום חדש, עם סיבה")] : []),
    ...(live && plan.sessions_total !== null ? [change("adjust", "תיקון יתרה", "כמה אימונים נותרו, עם סיבה")] : []),
    ...(live && inQueue && !openFreeze ? [change("freeze", "הקפאה רפואית", "התוקף נדחה בימי ההקפאה")] : []),
    // The dialog asks the server whether it can end today, and says why not.
    ...(live && inQueue ? [change("early_end", "סיום מוקדם", "המסלול הבא בתור יתחיל היום")] : []),
    ...(live ? [undo("cancel", "ביטול עסקה", "המסלול מסתיים היום, עם חישוב החזר לפי מדיניות הביטול")] : []),
    ...(canVoid ? [undo("void", "ביטול רישום", "רק למסלול שנרשם בטעות ועוד לא נוצל")] : []),
  ];
}
