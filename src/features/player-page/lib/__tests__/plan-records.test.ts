import { describe, expect, it } from "vitest";
import { planChanges, playerPayments, type ChangeSources, type PaymentOrder } from "../plan-records";

const order = (id: string, overrides: Partial<PaymentOrder> = {}): PaymentOrder => ({
  id,
  status: "paid",
  amountIls: 1200,
  method: "bit",
  installments: 1,
  planName: "כרטיסיית 10 אימונים",
  createdAt: "2026-10-14T09:00:00Z",
  paidAt: "2026-10-14T09:00:00Z",
  arboxPurchasedOn: null,
  receiptUrl: null,
  listPriceIls: null,
  discountReason: null,
  discountedBy: null,
  paymentLinkBy: null,
  cardEnteredBy: null,
  refunds: [],
  ...overrides,
});

const paidOne = (overrides: Partial<PaymentOrder>) => playerPayments([order("a", overrides)]).paid[0];

describe("playerPayments", () => {
  it("lists paid orders newest first and leaves out abandoned and closed ones", () => {
    const { paid, open } = playerPayments([
      order("old", { paidAt: "2026-06-05T09:00:00Z" }),
      order("new"),
      order("abandoned", { status: "pending", paidAt: null }),
      order("closed-link", { status: "failed", paidAt: null, paymentLinkBy: "s1" }),
    ]);
    expect(paid.map((p) => p.id)).toEqual(["new", "old"]);
    expect(open).toEqual([]);
  });

  it("dates a payment by its Israel day, an Arbox one by its purchase day", () => {
    expect(paidOne({ paidAt: "2026-10-14T22:30:00Z" }).day).toBe("2026-10-15");
    expect(paidOne({ method: "arbox", arboxPurchasedOn: "2026-09-01" }).day).toBe("2026-09-01");
  });

  it("names the method, installments and a plan given free", () => {
    expect(paidOne({ method: "card", installments: 3 }).how).toBe("כרטיס אשראי, 3 תשלומים");
    const free = paidOne({ amountIls: 0, method: "free", listPriceIls: 1200, discountReason: "מתנה", discountedBy: "עדן" });
    expect(free.how).toBe("ללא תשלום");
    expect(free.discount).toEqual({ listPrice: 1200, reason: "מתנה", by: "עדן", free: true });
  });

  it("does not show Arbox's missing amount as one shekel", () => {
    expect(paidOne({ method: "arbox", amountIls: 1 }).amountIls).toBeNull();
    expect(paidOne({ method: "arbox", amountIls: 900 }).amountIls).toBe(900);
  });

  it("says what was undone", () => {
    expect(paidOne({ status: "refunded", refunds: [{ amountIls: 500, createdAt: "2026-12-01T09:00:00Z" }] }).undone).toBe(
      "הוחזרו ₪500 ב-1.12.2026",
    );
    expect(paidOne({ status: "voided", refunds: [{ amountIls: 0, createdAt: "2026-12-01T09:00:00Z" }] }).undone).toBe(
      "הרישום בוטל, בלי החזר",
    );
    expect(paidOne({}).undone).toBeNull();
  });

  it("lists what still waits: a link, a card typed by staff and a held charge", () => {
    const at = (day: string) => ({ createdAt: `${day}T09:00:00Z`, paidAt: null });
    const { open } = playerPayments([
      order("link", { status: "pending", paymentLinkBy: "s1", ...at("2026-12-20") }),
      order("typed", { status: "pending", paymentLinkBy: "s1", cardEnteredBy: "s1", ...at("2026-12-19") }),
      order("held", { status: "charging", ...at("2026-12-18") }),
    ]);
    expect(open.map((o) => [o.id, o.what, o.when])).toEqual([
      ["link", "קישור לתשלום שעוד לא שולם", "נשלח להורה ב-20.12.2026"],
      ["typed", "חיוב בכרטיס שלא הושלם", "נפתח ב-19.12.2026"],
      ["held", "חיוב בכרטיס שעדיין בבדיקה", "נפתח ב-18.12.2026"],
    ]);
  });
});

const NONE: ChangeSources = { adjustments: [], freezes: [], undone: [], endedEarly: [] };
const base = { planId: "p", reason: "סיבה", by: "עדן" };
const adjustment = { ...base, sessionsBefore: null, sessionsAfter: null, endsBefore: null, endsAfter: null };
const what = (sources: Partial<ChangeSources>) => planChanges({ ...NONE, ...sources }).map((c) => c.what);

describe("planChanges", () => {
  it("says how the sessions and the end date moved", () => {
    expect(
      what({
        adjustments: [
          { ...adjustment, id: "1", sessionsBefore: 10, sessionsAfter: 11, at: "2026-11-05" },
          { ...adjustment, id: "2", sessionsBefore: 11, sessionsAfter: 8, at: "2026-11-04" },
          { ...adjustment, id: "3", endsBefore: "2027-01-10", endsAfter: "2027-01-20", at: "2026-11-03" },
          { ...adjustment, id: "4", endsBefore: "2027-01-10", endsAfter: "2027-01-01", at: "2026-11-02" },
          { ...adjustment, id: "5", endsAfter: "2027-01-01", at: "2026-11-01" },
        ],
      }),
    ).toEqual([
      "נוסף אימון אחד: 11 במקום 10 בכרטיסייה",
      "הורדו 3 אימונים: 8 במקום 11 בכרטיסייה",
      "התוקף הוארך: עד 20.1.2027 במקום 10.1.2027",
      "התוקף קוצר: עד 1.1.2027 במקום 10.1.2027",
      "התוקף נקבע עד 1.1.2027",
    ]);
  });

  it("shows a Freeze, and its end when staff ended it", () => {
    const freeze = { ...base, id: "f", startsOn: "2026-12-01", at: "2026-12-01T08:00:00Z" };
    expect(what({ freezes: [{ ...freeze, endsOn: "2026-12-10", endedAt: null, endedBy: null }] })).toEqual([
      "הקפאה רפואית, 1.12 עד 10.12.2026",
    ]);
    const ended = planChanges({
      ...NONE,
      freezes: [{ ...freeze, endsOn: "2026-12-09", endedAt: "2026-12-09T08:00:00Z", endedBy: "יואב" }],
    });
    expect(ended.map((c) => [c.what, c.by, c.why])).toEqual([
      ["ההקפאה הסתיימה ב-9.12.2026", "יואב", null],
      ["הקפאה רפואית מ-1.12.2026", "עדן", "סיבה"],
    ]);
  });

  it("puts a Void, a Cancellation and an Early end in the same list, newest first", () => {
    expect(
      what({
        undone: [
          { ...base, id: "v", kind: "void", at: "2026-10-01T08:00:00Z" },
          { ...base, id: "c", kind: "cancellation", at: "2026-12-01T08:00:00Z" },
        ],
        endedEarly: [{ ...base, id: "e", at: "2026-11-01T08:00:00Z" }],
      }),
    ).toEqual(["העסקה בוטלה", "המסלול הסתיים מוקדם", "הרישום בוטל"]);
  });
});
