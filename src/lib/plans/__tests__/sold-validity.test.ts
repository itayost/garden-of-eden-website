import { describe, it, expect } from "vitest";
import { saleDurationDays, soldValidity } from "../sold-validity";

const product = { name_he: "כרטיסיית 10 אימונים", duration_days: 120 };

describe("soldValidity", () => {
  it("keeps the Plan's own days once the sale is fulfilled", () => {
    expect(soldValidity({ terms_sessions_total: null, terms_duration_days: null, sold_duration_days: 90, product, plans: [{ duration_days: 98 }] })).toEqual({
      name_he: "כרטיסיית 10 אימונים",
      duration_days: 98,
    });
  });

  it("uses a manual Card's typed days before the Plan exists", () => {
    expect(soldValidity({ terms_sessions_total: 8, terms_duration_days: 45, sold_duration_days: 30, product, plans: [] })?.duration_days).toBe(45);
  });

  it("uses the validity the order was created on before the product's days now", () => {
    expect(soldValidity({ terms_sessions_total: null, terms_duration_days: null, sold_duration_days: 98, product, plans: [] })?.duration_days).toBe(98);
  });

  it("falls back to the product's days, and to nothing without a product", () => {
    expect(soldValidity({ terms_sessions_total: null, terms_duration_days: null, sold_duration_days: null, product, plans: null })?.duration_days).toBe(120);
    expect(soldValidity({ terms_sessions_total: null, terms_duration_days: null, sold_duration_days: null, product: null, plans: null })).toBeNull();
    expect(soldValidity(null)).toBeNull();
  });
});

describe("saleDurationDays", () => {
  it("keeps the validity the order was created on, whatever the catalog says now", () => {
    expect(saleDurationDays({ sold_duration_days: 98 }, { duration_days: 30 })).toBe(98);
  });
  it("uses the product's days for an order from before the snapshot", () => {
    expect(saleDurationDays({ sold_duration_days: null }, { duration_days: 30 })).toBe(30);
  });
});
