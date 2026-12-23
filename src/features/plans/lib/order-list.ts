import {
  canCheckWithPelecard,
  isRefundFlag,
  REFUND_FLAG_PREFIX,
  SUPERSEDED_NOTE,
} from "@/lib/payments/page-settlement";
import { paidNothing } from "@/lib/plans/paid";
import { leadPhoneSearchFragment } from "@/lib/validations/leads";
import type { MorningWebhookEvent, OrderStatus } from "@/types/plans";
import type { AdminOrderRow } from "./actions/admin-orders";
import { OLDER_LINK_PAID_NOTE, PAID_NOT_SAVED_PREFIX } from "./order-notes";
import { shekels } from "./sale-summary";

/** The orders screen's rules: what needs a person, in words, and the filters. Pure. */

/** How many orders the screen goes back. */
export const ORDERS_LIMIT = 200;

export type OrderAct = "retry" | "reconcile" | "invoice" | "credit_note";

export interface OrderProblem {
  /** The row's words. */
  title: string;
  /** What happened and what to do, for the open order. */
  detail: string;
  /** What the systems wrote, for whoever looks deeper; null when the words above say it. */
  technical: string | null;
  /** danger: money or a plan the family is missing. */
  tone: "danger" | "attention";
  /** What the screen can do about it; null when it is done elsewhere. */
  act: OrderAct | null;
}

type ProblemFields = Pick<
  AdminOrderRow,
  | "status"
  | "fulfilled_at"
  | "fulfillment_error"
  | "payment_method"
  | "amount_ils"
  | "morning_document_url"
  | "refundAwaitingCreditNote"
>;

const INVOICE_PREFIX = "invoice:";

/** The numbers of each payment to refund by hand: "עסקה 8841207, אישור 0341122". */
function refundPayments(note: string): string[] {
  return note
    .split(" | ")
    .filter((part) => part.startsWith(REFUND_FLAG_PREFIX))
    .map((part) => {
      const transaction = /transaction ([^,|]+)/.exec(part)?.[1]?.trim();
      const approval = /approval ([^,|]+)/.exec(part)?.[1]?.trim();
      return [transaction && `עסקה ${transaction}`, approval && `אישור ${approval}`].filter(Boolean).join(", ");
    });
}

/** The note beside any refund flags. */
const otherNote = (note: string | null) =>
  note
    ?.split(" | ")
    .filter((part) => !part.startsWith(REFUND_FLAG_PREFIX))
    .join(" | ") || null;

/** Everything on an order that waits for a person, the worst first. */
export function orderProblems(order: ProblemFields): OrderProblem[] {
  const note = order.fulfillment_error;
  const rest = otherNote(note);
  const problems: OrderProblem[] = [];

  if (order.status === "paid" && !order.fulfilled_at && order.payment_method !== "arbox") {
    problems.push({
      title: "שולם, אבל המסלול לא נפתח",
      detail: "התשלום נקלט, והמתאמן עדיין בלי מסלול. ניסיון חוזר פותח אותו בלי לחייב שוב.",
      technical: rest,
      tone: "danger",
      act: "retry",
    });
  }
  if (note && isRefundFlag(note)) {
    const payments = refundPayments(note);
    const each = shekels(order.amount_ils);
    const total = payments.length > 1 ? `${payments.length} חיובים של ${each}` : each;
    problems.push({
      title: payments.length > 1 ? "חיובים כפולים, להחזיר בפלאקארד" : "חיוב כפול, להחזיר בפלאקארד",
      detail: `הגיע חיוב נוסף על מסלול שכבר שולם או נסגר. יש להחזיר ${total} באתר של פלאקארד.`,
      technical: payments.filter(Boolean).join(" · ") || null,
      tone: "danger",
      act: null,
    });
  }
  if (order.status === "charging") {
    const charged = rest?.startsWith(PAID_NOT_SAVED_PREFIX) ?? false;
    problems.push({
      title: charged ? "הכרטיס חויב, וההזמנה לא עודכנה" : "לא ידוע אם הכרטיס חויב",
      detail: charged
        ? "פלאקארד אישר את החיוב, אבל ההזמנה לא נסגרה. הבדיקה משלימה אותה."
        : "התשובה מפלאקארד לא הגיעה. הבדיקה משלימה את ההזמנה אם היה חיוב, או מחזירה אותה לתשלום אם לא.",
      technical: rest,
      tone: "attention",
      act: "reconcile",
    });
  }
  if (rest?.startsWith(INVOICE_PREFIX) && canIssueInvoice(order)) {
    problems.push({
      title: "החשבונית לא הופקה",
      detail: `Morning החזיר: ${rest.slice(INVOICE_PREFIX.length).trim()}`,
      technical: null,
      tone: "attention",
      act: "invoice",
    });
  }
  if (order.refundAwaitingCreditNote) {
    problems.push({
      title: "הוחזר, חסר מספר חשבונית זיכוי",
      detail: "הזיכוי יוצא ידנית ב-Morning, והמספר נרשם כאן.",
      technical: null,
      tone: "attention",
      act: "credit_note",
    });
  }
  return problems;
}

/** A paid order whose receipt is still to come from Morning. */
export const canIssueInvoice = (
  order: Pick<AdminOrderRow, "status" | "fulfilled_at" | "morning_document_url" | "payment_method" | "amount_ils">,
): boolean =>
  order.status === "paid" &&
  Boolean(order.fulfilled_at) &&
  !order.morning_document_url &&
  order.payment_method !== "arbox" &&
  !paidNothing(order);

/** An unpaid order that may be looked up in Pelecard although nothing is known to be wrong. */
export const canLookUp = (order: Pick<AdminOrderRow, "status" | "payment_provider" | "fulfillment_error">): boolean =>
  order.status !== "charging" && canCheckWithPelecard(order);

/** Why an order that was never paid is closed; null when nothing is known. */
export function closedReason({ status, fulfillment_error: note }: Pick<AdminOrderRow, "status" | "fulfillment_error">): string | null {
  if (status !== "failed") return null;
  if (note === SUPERSEDED_NOTE) return "נשלח קישור חדש יותר במקומו";
  return note === OLDER_LINK_PAID_NOTE ? "קישור קודם של החניך כבר שולם" : null;
}

export interface OrderState {
  label: string;
  tone: "plain" | "neutral" | "attention" | "danger";
}

/** A paid order is plain text; colour is for what was not paid. */
export const ORDER_STATE: Record<OrderStatus, OrderState> = {
  pending: { label: "ממתין לתשלום", tone: "attention" },
  charging: { label: "בחיוב", tone: "attention" },
  paid: { label: "שולם", tone: "plain" },
  failed: { label: "נכשל", tone: "danger" },
  expired: { label: "פג", tone: "neutral" },
  voided: { label: "רישום בוטל", tone: "neutral" },
  refunded: { label: "הוחזר", tone: "neutral" },
};

export const ORDER_FILTERS = ["todo", "all", "pending", "paid", "failed", "undone", "discounts"] as const;
export type OrderFilter = (typeof ORDER_FILTERS)[number];

export const ORDER_FILTER_LABELS: Record<OrderFilter, string> = {
  todo: "לטיפול",
  all: "הכל",
  pending: "ממתינות לתשלום",
  paid: "שולמו",
  failed: "לא הושלמו",
  undone: "בוטלו או הוחזרו",
  discounts: "הנחות",
};

const FILTER_STATUSES: Partial<Record<OrderFilter, readonly OrderStatus[]>> = {
  pending: ["pending", "charging"],
  paid: ["paid"],
  failed: ["failed", "expired"],
  undone: ["voided", "refunded"],
};

type FilteredOrder = ProblemFields;

/** The orders of one filter. "לטיפול" puts money first; the rest keep their order (newest first). */
export function filterOrders<O extends FilteredOrder>(
  orders: readonly O[],
  discounted: readonly O[],
  filter: OrderFilter,
): O[] {
  if (filter === "discounts") return [...discounted];
  if (filter === "all") return [...orders];
  const statuses = FILTER_STATUSES[filter];
  if (statuses) return orders.filter((order) => statuses.includes(order.status));
  const waiting = orders.map((order) => ({ order, worst: orderProblems(order)[0] })).filter(({ worst }) => worst);
  return [
    ...waiting.filter(({ worst }) => worst.tone === "danger"),
    ...waiting.filter(({ worst }) => worst.tone !== "danger"),
  ].map(({ order }) => order);
}

/** The parent, the trainee or either phone, however it was typed. */
export function searchOrders<
  O extends Pick<AdminOrderRow, "parent_name" | "child_name" | "payer_phone" | "login_phone">,
>(orders: readonly O[], search: string): O[] {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...orders];
  const digits = /\p{L}/u.test(search) ? "" : leadPhoneSearchFragment(search);
  return orders.filter((order) => {
    const names = `${order.child_name} ${order.parent_name}`.toLowerCase();
    if (words.every((word) => names.includes(word))) return true;
    return digits !== "" && [order.payer_phone, order.login_phone].some((phone) => phone?.includes(digits));
  });
}

/** A Morning delivery no order took, in words. */
export function eventProblem(event: Pick<MorningWebhookEvent, "topic" | "error">): OrderProblem {
  const base = { technical: [event.topic, event.error].filter(Boolean).join(" · "), tone: "attention" as const, act: null };
  if (event.error?.startsWith("amount mismatch")) {
    return {
      ...base,
      title: "הסכום ששולם לא תואם להזמנה",
      detail: "Morning דיווח על תשלום בסכום אחר מזה של ההזמנה, ולכן היא לא נסגרה. צריך לבדוק מול Morning.",
    };
  }
  if (event.topic === "payment/received" && (event.error === "order not found" || event.error === "no order id in custom")) {
    return {
      ...base,
      title: "תשלום בלי הזמנה מתאימה",
      detail: "Morning דיווח על תשלום שהמערכת לא מצאה לו הזמנה. צריך לבדוק מול Morning למי הוא שייך.",
    };
  }
  return {
    ...base,
    title: "התראה שלא שויכה להזמנה",
    detail: "Morning שלח התראה שהמערכת לא ידעה לטפל בה. צריך לבדוק מול Morning במה מדובר.",
  };
}
