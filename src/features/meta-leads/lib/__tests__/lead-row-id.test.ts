import { describe, expect, it } from "vitest";
import { isValidUUID } from "@/lib/validations/common";
import { leadRowId } from "../lead-row-id";

describe("leadRowId", () => {
  it("gives the same uuid for the same Meta lead", () => {
    expect(leadRowId("1234567890123456")).toBe(leadRowId("1234567890123456"));
  });

  it("gives another uuid for another lead", () => {
    expect(leadRowId("1234567890123456")).not.toBe(leadRowId("1234567890123457"));
  });

  it("is a uuid the app accepts", () => {
    for (let i = 0; i < 200; i++) expect(isValidUUID(leadRowId(String(i)))).toBe(true);
  });
});
