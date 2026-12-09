import { describe, expect, it } from "vitest";
import {
  arboxPlanSchema,
  healthSchema,
  newTraineeLinkSchema,
  newTraineeSchema,
  paymentLinkSchema,
  productSchema,
  staffPaymentSchema,
} from "../plans-admin";

const UUID = "11111111-2222-4333-8444-555555555555";

describe("staffPaymentSchema", () => {
  it("accepts a cash payment and defaults confirmDuplicate to false", () => {
    const parsed = staffPaymentSchema.parse({
      traineeId: UUID,
      productId: UUID,
      paymentMethod: "cash",
      reference: "",
      sendWhatsApp: true,
    });
    expect(parsed.reference).toBeNull();
    expect(parsed.confirmDuplicate).toBe(false);
  });

  it("accepts a manual Card paid in cash with the empty free reason the sheet sends", () => {
    const parsed = staffPaymentSchema.parse({
      traineeId: UUID,
      productId: UUID,
      paymentMethod: "cash",
      reference: "",
      sendWhatsApp: true,
      manualCard: { sessions: 10, priceIls: 500, days: 90 },
      freeReason: "",
    });
    expect(parsed.freeReason).toBeNull();
    // A sheet opened before the subject field sends none.
    expect(parsed.manualCard).toEqual({ sessions: 10, priceIls: 500, days: 90, subject: null });
  });

  it("trims a manual Card's subject, reads an empty one as none, and refuses one too long", () => {
    const base = { traineeId: UUID, productId: UUID, paymentMethod: "cash", reference: "", sendWhatsApp: true };
    const withSubject = (subject: string | null) => ({ ...base, manualCard: { sessions: 10, priceIls: 500, days: 90, subject } });
    expect(staffPaymentSchema.parse(withSubject("  מחנה פסח ")).manualCard?.subject).toBe("מחנה פסח");
    expect(staffPaymentSchema.parse(withSubject("")).manualCard?.subject).toBeNull();
    expect(staffPaymentSchema.parse(withSubject(null)).manualCard?.subject).toBeNull();
    expect(staffPaymentSchema.safeParse(withSubject("א".repeat(61))).success).toBe(false);
  });

  it("keeps a free reason and refuses one too short to explain anything", () => {
    const base = { traineeId: UUID, productId: UUID, paymentMethod: "free", reference: "", sendWhatsApp: true };
    expect(staffPaymentSchema.parse({ ...base, freeReason: "  מלגה  " }).freeReason).toBe("מלגה");
    expect(staffPaymentSchema.safeParse({ ...base, freeReason: "א" }).success).toBe(false);
  });

  it("accepts a cheque with its bank details, and no details for any other method", () => {
    const base = { traineeId: UUID, productId: UUID, reference: "1002", sendWhatsApp: true };
    const cheque = { bank: "הפועלים", branch: "532", account: "123456" };
    expect(staffPaymentSchema.parse({ ...base, paymentMethod: "check", cheque }).cheque).toEqual(cheque);
    expect(staffPaymentSchema.parse({ ...base, paymentMethod: "cash" }).cheque).toBeNull();
  });

  it("refuses arbox: an Arbox plan has its own action with its own terms", () => {
    const result = staffPaymentSchema.safeParse({
      traineeId: UUID,
      productId: UUID,
      paymentMethod: "arbox",
      reference: "",
      sendWhatsApp: false,
    });
    expect(result.success).toBe(false);
  });

  it("refuses card: cards only come from the payment page", () => {
    const result = staffPaymentSchema.safeParse({
      traineeId: UUID,
      productId: UUID,
      paymentMethod: "card",
      reference: "",
      sendWhatsApp: true,
    });
    expect(result.success).toBe(false);
  });
});

describe("newTraineeSchema", () => {
  it("needs only the child, two phones, product, and method", () => {
    const parsed = newTraineeSchema.parse({
      productId: UUID,
      childName: "דני כהן",
      loginPhone: "0521234567",
      payerPhone: "0521234567",
      parentName: "",
      paymentMethod: "bit",
      reference: "1234",
      startsOn: "2026-09-11",
      sendWhatsApp: true,
    });
    expect(parsed.loginPhone).toBe("+972521234567");
    expect(parsed.parentName).toBeNull();
    expect(parsed.reference).toBe("1234");
  });

  it("accepts the empty free reason the sheet sends for a paid method", () => {
    const parsed = newTraineeSchema.parse({
      productId: UUID,
      childName: "דני כהן",
      loginPhone: "0521234567",
      payerPhone: "0521234567",
      parentName: "",
      paymentMethod: "cash",
      reference: "",
      startsOn: "2026-09-11",
      sendWhatsApp: true,
      freeReason: "",
    });
    expect(parsed.freeReason).toBeNull();
  });

  it("normalizes Auth and punctuated phone spellings", () => {
    const parsed = newTraineeSchema.parse({
      productId: UUID,
      childName: "דני כהן",
      loginPhone: "972521234567",
      payerPhone: "052-123-4567",
      parentName: "",
      paymentMethod: "bit",
      reference: "",
      startsOn: "2026-09-11",
      sendWhatsApp: true,
    });
    expect(parsed.loginPhone).toBe("+972521234567");
    expect(parsed.payerPhone).toBe("+972521234567");
  });

  it("rejects a multi-line child name", () => {
    const result = newTraineeSchema.safeParse({
      productId: UUID,
      childName: "דני\nכהן",
      loginPhone: "0521234567",
      payerPhone: "0521234567",
      parentName: "",
      paymentMethod: "cash",
      reference: "",
      startsOn: "2026-09-11",
      sendWhatsApp: true,
    });
    expect(result.success).toBe(false);
  });
});

describe("arboxPlanSchema", () => {
  const valid = {
    traineeId: UUID,
    productId: UUID,
    startsOn: "2026-09-24",
    endsOn: "2026-12-23",
    sessionsTotal: 20,
    amountIls: 2000,
    reference: "",
  };

  it("accepts what Arbox sold and defaults confirmDuplicate to false", () => {
    const parsed = arboxPlanSchema.parse(valid);
    expect(parsed.sessionsTotal).toBe(20);
    expect(parsed.amountIls).toBe(2000);
    expect(parsed.reference).toBeNull();
    expect(parsed.confirmDuplicate).toBe(false);
  });

  it("accepts no sessions for a subscription", () => {
    expect(arboxPlanSchema.safeParse({ ...valid, sessionsTotal: null }).success).toBe(true);
  });

  it("accepts a plan that starts and ends on the same day", () => {
    expect(arboxPlanSchema.safeParse({ ...valid, endsOn: valid.startsOn }).success).toBe(true);
  });

  it("refuses an end date before the start date", () => {
    const result = arboxPlanSchema.safeParse({ ...valid, endsOn: "2026-09-23" });
    expect(result.success).toBe(false);
  });

  it("refuses zero sessions and a zero amount", () => {
    expect(arboxPlanSchema.safeParse({ ...valid, sessionsTotal: 0 }).success).toBe(false);
    expect(arboxPlanSchema.safeParse({ ...valid, amountIls: 0 }).success).toBe(false);
  });

  it("refuses a malformed date", () => {
    expect(arboxPlanSchema.safeParse({ ...valid, startsOn: "24/09/2026" }).success).toBe(false);
  });
});

describe("healthSchema", () => {
  const VALID = {
    traineeId: UUID,
    medicalNotes: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    guardianName: "דנה כהן",
    guardianPhone: "0501234567",
  };

  it("normalizes the parent phone and keeps the name", () => {
    const parsed = healthSchema.parse(VALID);
    expect(parsed.guardianPhone).toBe("+972501234567");
    expect(parsed.guardianName).toBe("דנה כהן");
  });

  it("stores an empty parent name and phone as null", () => {
    const parsed = healthSchema.parse({ ...VALID, guardianName: " ", guardianPhone: "" });
    expect(parsed.guardianName).toBeNull();
    expect(parsed.guardianPhone).toBeNull();
  });

  it("refuses a bad parent phone", () => {
    const result = healthSchema.safeParse({ ...VALID, guardianPhone: "123" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe("מספר טלפון לא תקין");
  });
});

describe("paymentLinkSchema", () => {
  const link = { traineeId: UUID, productId: UUID, sendWhatsApp: true, discount: null, manualCard: null };

  it("sends a link by default", () => {
    const parsed = paymentLinkSchema.parse(link);
    expect(parsed.cardEntry).toBe(false);
    expect(parsed.phoneConsent).toBe(false);
  });

  it("lets staff type the card only once the parent agreed on the phone", () => {
    expect(paymentLinkSchema.safeParse({ ...link, cardEntry: true }).success).toBe(false);
    expect(paymentLinkSchema.safeParse({ ...link, cardEntry: true, phoneConsent: false }).success).toBe(false);
    expect(paymentLinkSchema.safeParse({ ...link, cardEntry: true, phoneConsent: true }).success).toBe(true);
  });
});

describe("newTraineeLinkSchema", () => {
  const link = {
    productId: UUID,
    childName: "נועם לוי",
    loginPhone: "0521234567",
    payerPhone: "0521234567",
    parentName: "",
    sendWhatsApp: true,
    discount: null,
  };

  it("sends a link by default", () => {
    expect(newTraineeLinkSchema.parse(link).cardEntry).toBe(false);
  });

  it("lets staff type the card only once the parent agreed on the phone", () => {
    expect(newTraineeLinkSchema.safeParse({ ...link, cardEntry: true }).success).toBe(false);
    expect(newTraineeLinkSchema.safeParse({ ...link, cardEntry: true, phoneConsent: true }).success).toBe(true);
  });
});

describe("productSchema blurb", () => {
  const base = {
    name_he: "כרטיסיית 10 אימונים",
    price_ils: 1600,
    sessions_total: 10,
    duration_days: 98,
    once_per_trainee: false,
    gift_he: "",
    is_active: true,
  };

  it("refuses a blurb that names a price per session", () => {
    expect(productSchema.safeParse({ ...base, blurb_he: "125 ₪ לאימון. תוקף: 14 שבועות" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, blurb_he: "3 מפגשים (120 ₪ למפגש)" }).success).toBe(false);
  });

  it("refuses a blurb that names a validity, which is its own field", () => {
    expect(productSchema.safeParse({ ...base, blurb_he: "תוקף: 6 חודשים" }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, blurb_he: "מנצלים בקצב שלכם. בתוקף חצי שנה" }).success).toBe(false);
  });

  it("accepts a blurb without one, and an empty blurb", () => {
    expect(productSchema.safeParse({ ...base, blurb_he: "מנצלים בקצב שלכם" }).success).toBe(true);
    expect(productSchema.safeParse({ ...base, blurb_he: "" }).success).toBe(true);
  });
});
