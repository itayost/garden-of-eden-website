import { awaitsCard } from "@/lib/plans/payment-link";
import { ARBOX_PLACEHOLDER_ILS } from "@/lib/plans/arbox-import-plan";
import { shortDateYear, shortSpan } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { PAYMENT_METHOD_LABELS_HE, type OrderStatus, type PaymentMethod } from "@/types/plans";

/** An order of the trainee as the payments card reads it. */
export interface PaymentOrder {
  id: string;
  status: OrderStatus;
  amountIls: number;
  method: PaymentMethod | null;
  installments: number;
  planName: string;
  createdAt: string;
  paidAt: string | null;
  arboxPurchasedOn: string | null;
  receiptUrl: string | null;
  listPriceIls: number | null;
  discountReason: string | null;
  discountedBy: string | null;
  paymentLinkBy: string | null;
  cardEnteredBy: string | null;
  refunds: { amountIls: number; createdAt: string }[];
}

export interface PaymentRow {
  id: string;
  /** Null when Arbox did not say how much was paid. */
  amountIls: number | null;
  /** How it was paid, or that nothing was. */
  how: string;
  /** The Israel day it was paid. */
  day: string;
  planName: string;
  receiptUrl: string | null;
  discount: { listPrice: number; reason: string | null; by: string | null; free: boolean } | null;
  /** What was undone since: the money returned, or that none was. */
  undone: string | null;
}

export interface OpenCharge {
  id: string;
  amountIls: number;
  what: string;
  when: string;
  planName: string;
}

export interface PlayerPayments {
  /** Not paid yet, newest first. */
  open: OpenCharge[];
  /** Newest first. */
  paid: PaymentRow[];
}

export const shekels = (amount: number) => `₪${amount.toLocaleString("he-IL")}`;

const PAID: readonly OrderStatus[] = ["paid", "refunded", "voided"];

const paidDay = (o: PaymentOrder) => o.arboxPurchasedOn ?? israelDateStr(o.paidAt ?? o.createdAt);

function howPaid(o: PaymentOrder): string {
  if (o.amountIls === 0) return PAYMENT_METHOD_LABELS_HE.free;
  const label = o.method === null ? "תשלום" : PAYMENT_METHOD_LABELS_HE[o.method];
  return o.installments > 1 ? `${label}, ${o.installments} תשלומים` : label;
}

function undoneText(o: PaymentOrder): string | null {
  const returned = o.refunds.filter((r) => r.amountIls > 0).map((r) => `הוחזרו ${shekels(r.amountIls)} ב-${shortDateYear(israelDateStr(r.createdAt))}`);
  if (returned.length > 0) return returned.join(", ");
  if (o.status === "voided") return "הרישום בוטל, בלי החזר";
  return o.status === "refunded" ? "העסקה בוטלה, בלי החזר" : null;
}

function toPaymentRow(o: PaymentOrder): PaymentRow {
  return {
    id: o.id,
    // An Arbox import writes 1 ILS where Arbox gave no amount.
    amountIls: o.method === "arbox" && o.amountIls === ARBOX_PLACEHOLDER_ILS ? null : o.amountIls,
    how: howPaid(o),
    day: paidDay(o),
    planName: o.planName,
    receiptUrl: o.receiptUrl,
    discount:
      o.listPriceIls === null
        ? null
        : { listPrice: o.listPriceIls, reason: o.discountReason, by: o.discountedBy, free: o.amountIls === 0 },
    undone: undoneText(o),
  };
}

function toOpenCharge(o: PaymentOrder): OpenCharge {
  const day = shortDateYear(israelDateStr(o.createdAt));
  const base = { id: o.id, amountIls: o.amountIls, planName: o.planName };
  if (o.status === "charging") return { ...base, what: "חיוב בכרטיס שעדיין בבדיקה", when: `נפתח ב-${day}` };
  if (o.cardEnteredBy !== null) return { ...base, what: "חיוב בכרטיס שלא הושלם", when: `נפתח ב-${day}` };
  return { ...base, what: "קישור לתשלום שעוד לא שולם", when: `נשלח להורה ב-${day}` };
}

/** What was paid for the trainee, and what still waits. An abandoned or closed order is neither. */
export function playerPayments(orders: readonly PaymentOrder[]): PlayerPayments {
  const newestFirst = (a: PaymentOrder, b: PaymentOrder) => b.createdAt.localeCompare(a.createdAt);
  return {
    open: orders
      .filter((o) => o.status === "charging" || awaitsCard({ payment_link_by: o.paymentLinkBy, status: o.status }))
      .sort(newestFirst)
      .map(toOpenCharge),
    paid: orders
      .filter((o) => PAID.includes(o.status))
      .sort((a, b) => paidDay(b).localeCompare(paidDay(a)) || newestFirst(a, b))
      .map(toPaymentRow),
  };
}

/** The records staff acts leave behind on a trainee's Plans. */
export interface ChangeSources {
  adjustments: {
    id: string;
    planId: string;
    sessionsBefore: number | null;
    sessionsAfter: number | null;
    endsBefore: string | null;
    endsAfter: string | null;
    reason: string;
    by: string | null;
    at: string;
  }[];
  freezes: {
    id: string;
    planId: string;
    startsOn: string;
    endsOn: string | null;
    reason: string;
    by: string | null;
    at: string;
    endedAt: string | null;
    endedBy: string | null;
  }[];
  /** Voids and Cancellations. */
  undone: { id: string; planId: string; kind: string; reason: string; by: string | null; at: string }[];
  endedEarly: { id: string; planId: string; reason: string | null; by: string | null; at: string }[];
}

export interface PlanChange {
  id: string;
  planId: string;
  /** What changed. */
  what: string;
  why: string | null;
  by: string | null;
  at: string;
}

function sessionsChange(before: number, after: number): string {
  const diff = Math.abs(after - before);
  const verb = after > before ? (diff === 1 ? "נוסף אימון אחד" : `נוספו ${diff} אימונים`) : diff === 1 ? "הורד אימון אחד" : `הורדו ${diff} אימונים`;
  return `${verb}: ${after} במקום ${before} בכרטיסייה`;
}

function endChange(before: string | null, after: string): string {
  if (before === null || before === after) return `התוקף נקבע עד ${shortDateYear(after)}`;
  return `התוקף ${after > before ? "הוארך" : "קוצר"}: עד ${shortDateYear(after)} במקום ${shortDateYear(before)}`;
}

/** Every change staff made on the trainee's Plans after the sale, newest first. */
export function planChanges({ adjustments, freezes, undone, endedEarly }: ChangeSources): PlanChange[] {
  const changes: PlanChange[] = [
    ...adjustments.flatMap(({ id, planId, sessionsBefore, sessionsAfter, endsBefore, endsAfter, reason, by, at }) => {
      const what =
        endsAfter !== null
          ? endChange(endsBefore, endsAfter)
          : sessionsBefore !== null && sessionsAfter !== null
            ? sessionsChange(sessionsBefore, sessionsAfter)
            : null;
      return what === null ? [] : [{ id, planId, what, why: reason, by, at }];
    }),
    ...freezes.flatMap((f) => [
      {
        id: f.id,
        planId: f.planId,
        what: f.endsOn === null || f.endedAt !== null ? `הקפאה רפואית מ-${shortDateYear(f.startsOn)}` : `הקפאה רפואית, ${shortSpan(f.startsOn, f.endsOn)}`,
        why: f.reason,
        by: f.by,
        at: f.at,
      },
      ...(f.endedAt !== null && f.endsOn !== null
        ? [{ id: `${f.id}-end`, planId: f.planId, what: `ההקפאה הסתיימה ב-${shortDateYear(f.endsOn)}`, why: null, by: f.endedBy, at: f.endedAt }]
        : []),
    ]),
    ...undone.map(({ kind, reason, ...rest }) => ({ ...rest, what: kind === "void" ? "הרישום בוטל" : "העסקה בוטלה", why: reason })),
    ...endedEarly.map(({ reason, ...rest }) => ({ ...rest, what: "המסלול הסתיים מוקדם", why: reason })),
  ];
  return changes.sort((a, b) => b.at.localeCompare(a.at));
}
