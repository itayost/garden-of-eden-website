import { describe, expect, it } from "vitest";
import { saleAmounts, saleStart } from "../sale-summary";

const TODAY = "2026-12-23";

describe("saleAmounts", () => {
  it("is the list price, with nothing struck", () => {
    expect(saleAmounts({ price: 1200 })).toEqual({ amount: 1200, list: null });
  });
  it("strikes the list price of a discount and of a plan given free", () => {
    expect(saleAmounts({ price: 1200, discounted: 1100 })).toEqual({ amount: 1100, list: 1200 });
    expect(saleAmounts({ price: 1200, free: true })).toEqual({ amount: 0, list: 1200 });
  });
  it("waits for a product", () => {
    expect(saleAmounts({ price: null, free: true })).toEqual({ amount: null, list: null });
  });
});

describe("saleStart", () => {
  const queue = { startsOn: "2027-01-21", startsAfterCurrent: true, startsWhenCardRunsOut: false };
  it("says today or the chosen day", () => {
    expect(saleStart({ chosen: TODAY, today: TODAY })).toBe("מתחיל היום, 23.12.2026");
    expect(saleStart({ chosen: "2027-01-03", today: TODAY })).toBe("מתחיל ב-3.1.2027");
    expect(saleStart({ chosen: null, today: TODAY })).toBe("מתחיל היום, 23.12.2026");
  });
  it("waits behind the running plan", () => {
    expect(saleStart({ chosen: null, queue, today: TODAY })).toBe("מתחיל ב-21.1.2027, אחרי סיום המסלול הנוכחי");
    expect(saleStart({ chosen: null, queue: { ...queue, startsWhenCardRunsOut: true }, today: TODAY })).toBe(
      "מתחיל כשהכרטיסייה תיגמר, לכל המאוחר ב-21.1.2027",
    );
  });
  it("goes by the chosen day where one may be chosen, as for an add-on", () => {
    expect(saleStart({ chosen: TODAY, queue, today: TODAY })).toBe("מתחיל היום, 23.12.2026");
  });
});
