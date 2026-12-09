import { describe, it, expect } from "vitest";
import { saleTerms, soldValidity } from "../sold-validity";

const product = { name_he: "כרטיסיית 10 אימונים", duration_days: 120, sessions_total: 10 };
const unstamped = { terms_sessions_total: null, terms_duration_days: null, sold_duration_days: null, sold_sessions_total: null };

describe("saleTerms", () => {
  it("uses a manual Card's typed terms first", () => {
    const order = { ...unstamped, terms_sessions_total: 8, terms_duration_days: 45, sold_duration_days: 30, sold_sessions_total: 4 };
    expect(saleTerms(order, product)).toEqual({ sessionsTotal: 8, durationDays: 45 });
  });

  it("keeps what the product was when the order was created, whatever the catalog says now", () => {
    expect(saleTerms({ ...unstamped, sold_duration_days: 98, sold_sessions_total: 12 }, product)).toEqual({
      sessionsTotal: 12,
      durationDays: 98,
    });
  });

  it("keeps a stamped Subscription without a session count", () => {
    expect(saleTerms({ ...unstamped, sold_duration_days: 30 }, product)).toEqual({ sessionsTotal: null, durationDays: 30 });
  });

  it("uses the product as it is now for an order from before the stamp", () => {
    expect(saleTerms(unstamped, product)).toEqual({ sessionsTotal: 10, durationDays: 120 });
  });
});

describe("soldValidity", () => {
  it("keeps the Plan's own days once the sale is fulfilled", () => {
    expect(soldValidity({ ...unstamped, sold_duration_days: 90, product, plans: [{ duration_days: 98 }] })).toEqual({
      name_he: "כרטיסיית 10 אימונים",
      duration_days: 98,
    });
  });

  it("uses what the order bought before the Plan exists", () => {
    expect(soldValidity({ ...unstamped, terms_sessions_total: 8, terms_duration_days: 45, product, plans: [] })?.duration_days).toBe(45);
    expect(soldValidity({ ...unstamped, sold_duration_days: 98, product, plans: [] })?.duration_days).toBe(98);
    expect(soldValidity({ ...unstamped, product, plans: null })?.duration_days).toBe(120);
  });

  it("is null without a product", () => {
    expect(soldValidity({ ...unstamped, product: null, plans: null })).toBeNull();
    expect(soldValidity(null)).toBeNull();
  });
});
