import { describe, expect, it } from "vitest";
import { sameContact } from "../contacts";

describe("sameContact", () => {
  it("joins one phone written two ways and keeps the fuller name", () => {
    expect(sameContact({ name: "מיכל", phone: "+972501234567" }, { name: "מיכל לוי", phone: "050-1234567" })).toEqual({
      name: "מיכל לוי",
      phone: "+972501234567",
    });
    expect(sameContact({ name: "מיכל לוי", phone: "0501234567" }, { name: null, phone: "0501234567" })?.name).toBe("מיכל לוי");
  });
  it("keeps two people apart", () => {
    expect(sameContact({ name: "מיכל", phone: "0501234567" }, { name: "אבי", phone: "0501234567" })).toBeNull();
    expect(sameContact({ name: "מיכל", phone: "0501234567" }, { name: "מיכל", phone: "0501234568" })).toBeNull();
    expect(sameContact({ name: "מיכל", phone: null }, { name: "מיכל", phone: null })).toBeNull();
  });
});
