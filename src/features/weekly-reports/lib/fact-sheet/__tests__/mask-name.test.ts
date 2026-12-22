import { describe, expect, test } from "vitest";
import { maskName } from "../mask-name";

describe("maskName", () => {
  test("takes the first name, the last name and both together out of a text", () => {
    expect(maskName("אורי עבד קשה, לאורי יש בעיטה טובה. אורי ישראלי בלט.", "אורי ישראלי")).toBe(
      "{שם} עבד קשה, ל{שם} יש בעיטה טובה. {שם} בלט.",
    );
  });

  test("leaves the name alone inside another word", () => {
    expect(maskName("מאורים ותאורים, האוריינות", "אורי")).toBe("מאורים ותאורים, האוריינות");
  });

  test("a two-letter name is matched only on its own", () => {
    expect(maskName("דן רץ מהר, לדני אין כדור, לדן", "דן")).toBe("{שם} רץ מהר, לדני אין כדור, לדן");
  });

  test("an everyday word that ends in a short name stays whole", () => {
    expect(maskName("דור שלט בכדור, והכדור לדור. בגיל הזה", "דור")).toBe("{שם} שלט בכדור, והכדור ל{שם}. בגיל הזה");
    expect(maskName("בגיל הזה לגיל יש קצב", "גיל")).toBe("בגיל הזה ל{שם} יש קצב");
  });

  test("masks both children of a shared account", () => {
    expect(maskName("נועה ואיתי הגיעו", "נועה + איתי כהן")).toBe("{שם} ו{שם} הגיעו");
  });

  test("a profile with no name changes nothing", () => {
    expect(maskName("עבד קשה", null)).toBe("עבד קשה");
  });
});
