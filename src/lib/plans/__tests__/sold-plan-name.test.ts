import { describe, expect, it } from "vitest";
import { ARBOX_CARD_NAME, soldPlanName } from "../sold-plan-name";

const card10 = { name_he: "כרטיסיית 10 אימונים", kind: "session_card" };
const monthly = { name_he: "מנוי חודשי", kind: "subscription" };
const catalog = { terms_sessions_total: null, terms_duration_days: null };

describe("soldPlanName", () => {
  it("names a Card paid in Arbox without a number, since its sold size is unknown", () => {
    expect(soldPlanName(card10, { ...catalog, payment_method: "arbox" })).toBe("כרטיסייה מ-Arbox");
    expect(ARBOX_CARD_NAME).not.toMatch(/\d/);
  });

  it("keeps the product name of an Arbox membership", () => {
    expect(soldPlanName(monthly, { ...catalog, payment_method: "arbox" })).toBe("מנוי חודשי");
  });

  it("keeps the product name of a Card sold in the app", () => {
    expect(soldPlanName(card10, { ...catalog, payment_method: "cash" })).toBe("כרטיסיית 10 אימונים");
    expect(soldPlanName(card10, { ...catalog, payment_method: null })).toBe("כרטיסיית 10 אימונים");
  });

  it("names a manual Card by the terms it was sold on", () => {
    const manual = { name_he: "כרטיסייה ידנית", kind: "session_card" };
    expect(soldPlanName(manual, { payment_method: "card", terms_sessions_total: 12, terms_duration_days: 60 })).toBe(
      "כרטיסייה ידנית: 12 אימונים, 60 ימים",
    );
  });
});
