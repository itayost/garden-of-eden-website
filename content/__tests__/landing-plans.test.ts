import { describe, it, expect } from "vitest";
import type { PlanProduct } from "@/types/plans";
import { periodFor } from "@/lib/plans/plan-period";
import { featuresFor } from "../landing-plans";

function product(overrides: Partial<PlanProduct>): PlanProduct {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    branch_id: "00000000-0000-4000-8000-000000000002",
    slug: "intro_pack",
    name_he: "חבילת היכרות",
    blurb_he: null,
    kind: "session_card",
    price_ils: 360,
    sessions_total: 3,
    duration_days: 98,
    once_per_trainee: true,
    gift_he: null,
    is_active: true,
    order_index: 1,
    created_at: "2026-09-10T00:00:00Z",
    updated_at: "2026-09-10T00:00:00Z",
    staff_terms: false,
    max_installments: 1,
    ...overrides,
  };
}

describe("featuresFor", () => {
  it("names the session count the catalog sells, never a fixed one", () => {
    expect(featuresFor(product({ sessions_total: 3 }))[0]).toBe("3 אימונים להיכרות");
    expect(featuresFor(product({ sessions_total: 4 }))[0]).toBe("4 אימונים להיכרות");
    expect(featuresFor(product({ slug: "card_10", sessions_total: 10 }))[0]).toBe("10 אימונים");
    expect(featuresFor(product({ slug: "card_20", sessions_total: 20 }))[0]).toBe("20 אימונים");
  });
  it("agrees with the period under the price", () => {
    expect(periodFor(product({ sessions_total: 3 }))).toBe("3 אימונים, בתוקף 14 שבועות");
  });
});
