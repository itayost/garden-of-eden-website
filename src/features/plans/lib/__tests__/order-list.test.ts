import { describe, expect, it } from "vitest";
import { REFUND_FLAG_PREFIX, SUPERSEDED_NOTE } from "@/lib/payments/page-settlement";
import { canIssueInvoice, canLookUp, closedReason, eventProblem, filterOrders, orderProblems, searchOrders } from "../order-list";
import { PAID_NOT_SAVED_PREFIX } from "../order-notes";

type Fields = Parameters<typeof orderProblems>[0];
const paid: Fields = {
  status: "paid",
  fulfilled_at: "2026-12-22T10:00:00Z",
  fulfillment_error: null,
  payment_method: "card",
  amount_ils: 1200,
  morning_document_url: "https://morning/doc",
  refundAwaitingCreditNote: null,
};
const acts = (order: Partial<Fields>) => orderProblems({ ...paid, ...order }).map((p) => p.act);

describe("orderProblems", () => {
  it("has nothing to say about a finished sale", () => {
    expect(orderProblems(paid)).toEqual([]);
    expect(orderProblems({ ...paid, status: "pending", fulfilled_at: null })).toEqual([]);
  });

  it("asks for a retry when the plan was not opened, but never for an Arbox order", () => {
    const [problem] = orderProblems({ ...paid, fulfilled_at: null, fulfillment_error: "branch link: timeout" });
    expect(problem).toMatchObject({ act: "retry", tone: "danger", technical: "branch link: timeout" });
    expect(acts({ fulfilled_at: null, payment_method: "arbox" })).toEqual([]);
  });

  it("names the payments to refund by hand and keeps the note beside them", () => {
    const flag = (t: string) => `${REFUND_FLAG_PREFIX} already paid, transaction ${t}, approval 77`;
    const [one] = orderProblems({ ...paid, fulfillment_error: flag("8841207") });
    expect(one).toMatchObject({ act: null, tone: "danger", technical: "עסקה 8841207, אישור 77" });
    expect(one.detail).toContain("₪1,200");
    const two = orderProblems({ ...paid, morning_document_url: null, fulfillment_error: `${flag("1")} | ${flag("2")} | invoice: bad cheque` });
    expect(two[0].technical).toBe("עסקה 1, אישור 77 · עסקה 2, אישור 77");
    expect(two[0].detail).toContain("2 חיובים של ₪1,200");
    expect(two[1]).toMatchObject({ act: "invoice", detail: "Morning החזיר: bad cheque" });
  });

  it("tells an unknown charge from one that went through", () => {
    const held = { ...paid, status: "charging" as const, fulfilled_at: null };
    expect(orderProblems(held)[0].title).toBe("לא ידוע אם הכרטיס חויב");
    expect(orderProblems({ ...held, fulfillment_error: `${PAID_NOT_SAVED_PREFIX} timeout` })[0].title).toBe("הכרטיס חויב, וההזמנה לא עודכנה");
  });

  it("says why an invoice failed, until it is issued", () => {
    const failed = { ...paid, morning_document_url: null, fulfillment_error: "invoice: מספר חשבון לא תקין" };
    expect(orderProblems(failed)[0].detail).toBe("Morning החזיר: מספר חשבון לא תקין");
    expect(orderProblems({ ...failed, morning_document_url: "https://morning/doc" })).toEqual([]);
  });

  it("asks for a missing credit note number", () => {
    expect(acts({ status: "refunded", refundAwaitingCreditNote: "r1" })).toEqual(["credit_note"]);
  });
});

it("canIssueInvoice leaves out free, Arbox and unopened sales", () => {
  const open = { ...paid, morning_document_url: null };
  expect(canIssueInvoice(open)).toBe(true);
  expect(canIssueInvoice({ ...open, amount_ils: 0 })).toBe(false);
  expect(canIssueInvoice({ ...open, payment_method: "arbox" })).toBe(false);
  expect(canIssueInvoice({ ...open, fulfilled_at: null })).toBe(false);
});

it("canLookUp offers Pelecard for an open card order, not for a held one", () => {
  expect(canLookUp({ status: "pending", payment_provider: "isracard", fulfillment_error: null })).toBe(true);
  expect(canLookUp({ status: "pending", payment_provider: "manual", fulfillment_error: null })).toBe(false);
  expect(canLookUp({ status: "charging", payment_provider: "isracard", fulfillment_error: null })).toBe(false);
});

it("closedReason explains a link that was replaced", () => {
  expect(closedReason({ status: "failed", fulfillment_error: SUPERSEDED_NOTE })).toBe("נשלח קישור חדש יותר במקומו");
  expect(closedReason({ status: "failed", fulfillment_error: "x" })).toBeNull();
});

describe("filterOrders", () => {
  const orders = [
    { ...paid, id: "invoice", morning_document_url: null, fulfillment_error: "invoice: x" },
    { ...paid, id: "done" },
    { ...paid, id: "stuck", fulfilled_at: null },
    { ...paid, id: "waiting", status: "pending" as const, fulfilled_at: null },
    { ...paid, id: "void", status: "voided" as const },
  ];
  const ids = (filter: Parameters<typeof filterOrders>[2]) => filterOrders(orders, [orders[1]], filter).map((o) => o.id);
  it("puts a missing plan before a missing invoice", () => expect(ids("todo")).toEqual(["stuck", "invoice"]));
  it("splits the rest by how they ended", () => {
    expect(ids("paid")).toEqual(["invoice", "done", "stuck"]);
    expect(ids("pending")).toEqual(["waiting"]);
    expect(ids("undone")).toEqual(["void"]);
    expect(ids("failed")).toEqual([]);
    expect(ids("discounts")).toEqual(["done"]);
    expect(ids("all")).toHaveLength(5);
  });
});

describe("searchOrders", () => {
  const orders = [{ parent_name: "מיכל לוי", child_name: "עומר לוי", payer_phone: "+972500000002", login_phone: "+972520000040" }];
  it("finds by either name or either phone", () => {
    expect(searchOrders(orders, "לוי עומר")).toHaveLength(1);
    expect(searchOrders(orders, "050-0000002")).toHaveLength(1);
    expect(searchOrders(orders, "0520000040")).toHaveLength(1);
    expect(searchOrders(orders, "0541111111")).toEqual([]);
    expect(searchOrders(orders, "דני")).toEqual([]);
  });
});

it("eventProblem names a payment with no order and a wrong amount", () => {
  expect(eventProblem({ topic: "payment/received", error: "order not found" }).title).toBe("תשלום בלי הזמנה מתאימה");
  expect(eventProblem({ topic: "payment/received", error: "amount mismatch: paid 1, order 2" }).title).toBe("הסכום ששולם לא תואם להזמנה");
  expect(eventProblem({ topic: "document/created", error: "unhandled topic document/created" }).title).toBe("התראה שלא שויכה להזמנה");
});
