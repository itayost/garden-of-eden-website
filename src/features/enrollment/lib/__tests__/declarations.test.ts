import { describe, expect, it } from "vitest";
import { HEALTH_DECLARATION, PAYMENT_DECLARATION, signedDeclarations } from "../declarations";

const signed = { agreement_version: "2026-12-validity", authorizes_payment: true, photo_consent: true };

describe("signedDeclarations", () => {
  it("repeats the full wording that was signed, with the terms version", () => {
    const lines = signedDeclarations(signed);
    expect(lines[0]).toBe(HEALTH_DECLARATION);
    expect(lines[0]).toContain("ואין מניעה רפואית ידועה מלבד המפורט לעיל");
    expect(lines[1]).toBe(
      "אני מאשר/ת כי קראתי את תקנון גארדן אוף עדן (גרסה \u20662026-12-validity\u2069) ואת מדיניות ביטול העסקה במלואם, הבנתי את תנאיהם, לרבות החזרים וחיוב, ואני מסכים/ה להם.",
    );
    expect(lines[2]).toBe(PAYMENT_DECLARATION);
    expect(lines[3]).toContain("מאשר/ת צילום");
  });

  it("leaves out the charge on a Plan given without payment", () => {
    const lines = signedDeclarations({ ...signed, authorizes_payment: false, photo_consent: false });
    expect(lines).toHaveLength(3);
    expect(lines).not.toContain(PAYMENT_DECLARATION);
    expect(lines[2]).toContain("לא מעוניין/ת בצילום");
  });
});
