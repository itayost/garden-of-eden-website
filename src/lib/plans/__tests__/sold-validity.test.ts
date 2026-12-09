import { describe, it, expect } from "vitest";
import { soldValidity } from "../sold-validity";

const product = { name_he: "כרטיסיית 10 אימונים", duration_days: 120 };

describe("soldValidity", () => {
  it("keeps the Plan's own days once the sale is fulfilled", () => {
    expect(soldValidity({ terms_duration_days: null, product, plans: [{ duration_days: 98 }] })).toEqual({
      name_he: "כרטיסיית 10 אימונים",
      duration_days: 98,
    });
  });

  it("uses a manual Card's typed days before the Plan exists", () => {
    expect(soldValidity({ terms_duration_days: 45, product, plans: [] })?.duration_days).toBe(45);
  });

  it("falls back to the product's days, and to nothing without a product", () => {
    expect(soldValidity({ terms_duration_days: null, product, plans: null })?.duration_days).toBe(120);
    expect(soldValidity({ terms_duration_days: null, product: null, plans: null })).toBeNull();
    expect(soldValidity(null)).toBeNull();
  });
});
