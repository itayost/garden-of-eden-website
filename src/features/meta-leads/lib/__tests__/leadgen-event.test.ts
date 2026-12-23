import { describe, expect, it } from "vitest";
import { hasNewLead } from "../leadgen-event";

describe("hasNewLead", () => {
  it("is true only for a Page's leadgen change", () => {
    const page = (field: string) => ({ object: "page", entry: [{ id: "1", changes: [{ field, value: { leadgen_id: "2" } }] }] });
    expect(hasNewLead(page("leadgen"))).toBe(true);
    expect(hasNewLead(page("feed"))).toBe(false);
    expect(hasNewLead({ ...page("leadgen"), object: "user" })).toBe(false);
    expect(hasNewLead(null)).toBe(false);
    expect(hasNewLead({ object: "page", entry: "x" })).toBe(false);
  });
});
