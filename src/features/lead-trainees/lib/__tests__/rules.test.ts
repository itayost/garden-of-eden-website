import { describe, expect, it } from "vitest";
import { nameSearchTerm, paidLabel, suggestTrainees, wasRegisteredBefore } from "../rules";

const lead = { name: "דנה כהן", createdAt: "2026-06-10T08:00:00Z" };
const account = (id: string, name: string | null, createdAt: string) => ({ id, name, createdAt });

describe("wasRegisteredBefore", () => {
  it("is true only when the account came first", () => {
    expect(wasRegisteredBefore("2026-06-09T08:00:00Z", lead.createdAt)).toBe(true);
    expect(wasRegisteredBefore("2026-06-10T08:00:01+00:00", lead.createdAt)).toBe(false);
  });
});

describe("suggestTrainees", () => {
  it("offers the same family name, registered near the lead, closest first", () => {
    const found = suggestTrainees(lead, [
      account("late", "נועם כהן", "2026-06-30T08:00:00Z"),
      account("near", "איתי  כהן ", "2026-06-12T08:00:00Z"),
      account("other", "איתי לוי", "2026-06-12T08:00:00Z"),
      account("years", "גיל כהן", "2025-01-01T08:00:00Z"),
      account("after", "גיל כהן", "2026-08-01T08:00:00Z"),
      account("none", null, "2026-06-12T08:00:00Z"),
    ]);
    expect(found.map(({ id }) => id)).toEqual(["near", "late"]);
  });

  it("matches a family name of two words", () => {
    const two = suggestTrainees({ ...lead, name: "רון בן דוד" }, [
      account("a", "יואב בן דוד", "2026-06-12T08:00:00Z"),
      account("b", "יואב דוד", "2026-06-12T08:00:00Z"),
    ]);
    expect(two.map(({ id }) => id)).toEqual(["a"]);
  });

  it("offers nobody for a lead with a first name only", () => {
    expect(suggestTrainees({ ...lead, name: "דנה" }, [account("a", "דנה", "2026-06-12T08:00:00Z")])).toEqual([]);
  });

  it("keeps every match, so a limit can come after the branch check", () => {
    const many = ["1", "2", "3", "4"].map((id) => account(id, `ילד${id} כהן`, "2026-06-12T08:00:00Z"));
    expect(suggestTrainees(lead, many)).toHaveLength(4);
  });
});

describe("paidLabel", () => {
  it("names the last payment, else Arbox, else none", () => {
    expect(paidLabel({ paidOn: "2026-06-12", arboxPaid: true })).toBe("תשלום אחרון 12/06/2026");
    expect(paidLabel({ paidOn: null, arboxPaid: true })).toBe("קנה מנוי ב-Arbox");
    expect(paidLabel({ paidOn: null, arboxPaid: false })).toBe("אין תשלום");
  });
});

describe("nameSearchTerm", () => {
  it("drops what a pattern would read as a wildcard and asks for two letters", () => {
    expect(nameSearchTerm("  איתי%_ ")).toBe("איתי");
    expect(nameSearchTerm("א")).toBeNull();
    expect(nameSearchTerm("%%")).toBeNull();
  });
});
