import { describe, expect, it } from "vitest";
import type { PlanProduct } from "@/types/plans";
import { catalogGroups, catalogRow } from "../catalog-rows";

const product = (overrides: Partial<PlanProduct> = {}): PlanProduct => ({
  id: "p1",
  branch_id: "ka",
  slug: "monthly",
  name_he: "מנוי חודשי",
  blurb_he: "2 אימונים בשבוע",
  kind: "subscription",
  price_ils: 850,
  sessions_total: null,
  duration_days: 30,
  once_per_trainee: false,
  gift_he: null,
  is_active: true,
  order_index: 0,
  created_at: "",
  updated_at: "",
  staff_terms: false,
  max_installments: 3,
  ...overrides,
});

describe("catalogRow", () => {
  it("puts a monthly plan's period under its price", () => {
    expect(catalogRow(product())).toEqual({
      blurb: "2 אימונים בשבוע",
      period: null,
      perMonth: true,
      installments: "עד 3 תשלומים",
    });
  });

  it("says the session count once", () => {
    const intro = product({
      kind: "session_card",
      blurb_he: "3 מפגשים (120 ₪ למפגש). חד-פעמי לשחקן חדש",
      sessions_total: 3,
      duration_days: 98,
      max_installments: 1,
    });
    expect(catalogRow(intro)).toEqual({
      blurb: "חד-פעמי לשחקן חדש",
      period: "3 אימונים, בתוקף 14 שבועות",
      perMonth: false,
      installments: null,
    });
  });

  it("keeps a count that is not the plan's own", () => {
    const row = catalogRow(product({ kind: "session_card", blurb_he: "2 מפגשים", sessions_total: 10, duration_days: 98 }));
    expect(row.blurb).toBe("2 מפגשים");
  });

  it("drops a blurb that only repeats the period", () => {
    const single = product({ kind: "addon", blurb_he: "מפגש אחד", sessions_total: 1, max_installments: 1 });
    expect(catalogRow(single)).toMatchObject({ blurb: null, period: "מפגש אחד" });
  });
});

describe("catalogGroups", () => {
  it("keeps the order and sets Add-ons apart", () => {
    const groups = catalogGroups([product({ id: "a" }), product({ id: "b", kind: "addon" }), product({ id: "c", kind: "term" })]);
    expect(groups.map((g) => [g.title, g.products.map((p) => p.id)])).toEqual([
      ["מסלולי אימונים", ["a", "c"]],
      ["תוספות", ["b"]],
    ]);
  });

  it("leaves out an empty group", () => {
    expect(catalogGroups([product()]).map((g) => g.title)).toEqual(["מסלולי אימונים"]);
  });
});
