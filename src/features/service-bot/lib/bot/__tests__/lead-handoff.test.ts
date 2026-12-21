import { describe, expect, it } from "vitest";
import { LEAD_HANDOFF_REASON, leadHandoffSummary } from "../lead-handoff";

describe("leadHandoffSummary", () => {
  it("names the player, the branch and the birth year", () => {
    expect(leadHandoffSummary({ name: "אריאל גוזלן", branch: "haifa", birthYear: 2016 })).toBe(
      "אריאל גוזלן, חיפה, שנת לידה 2016",
    );
  });

  it("leaves out a birth year the customer did not give", () => {
    expect(leadHandoffSummary({ name: "נועם", branch: "kiryat_ata", birthYear: null })).toBe("נועם, קריית אתא");
  });

  it("has a fixed reason staff recognise", () => {
    expect(LEAD_HANDOFF_REASON).toBe("ליד חדש מהבוט");
  });
});
