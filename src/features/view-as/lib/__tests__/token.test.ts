import { describe, expect, it } from "vitest";
import { signReportToken, verifyReportToken } from "@/features/weekly-reports/lib/report-token";
import { signViewAsToken, verifyViewAsToken } from "../token";

const SECRET = "test-secret";
const STAFF = "11111111-1111-4111-8111-111111111111";
const TRAINEE = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";
const EXPIRES = 2_000_000_000;
const NOW = EXPIRES - 60;

function withPart(token: string, index: number, value: string): string {
  return token
    .split(".")
    .map((part, i) => (i === index ? value : part))
    .join(".");
}

describe("view-as token", () => {
  it("is viewas.<staff>.<trainee>.<expiry>.<mac>", () => {
    const parts = signViewAsToken(STAFF, TRAINEE, EXPIRES, SECRET).split(".");
    expect(parts.slice(0, 4)).toEqual(["viewas", STAFF, TRAINEE, String(EXPIRES)]);
    expect(parts[4]).toMatch(/^[0-9a-f]{64}$/);
  });

  it("round-trips", () => {
    const token = signViewAsToken(STAFF, TRAINEE, EXPIRES, SECRET);
    expect(verifyViewAsToken(token, NOW, SECRET)).toEqual({ staffId: STAFF, traineeId: TRAINEE, expiresAt: EXPIRES });
  });

  it("refuses an expired token", () => {
    const token = signViewAsToken(STAFF, TRAINEE, EXPIRES, SECRET);
    expect(verifyViewAsToken(token, EXPIRES, SECRET)).toBeNull();
  });

  it("refuses another secret", () => {
    const token = signViewAsToken(STAFF, TRAINEE, EXPIRES, SECRET);
    expect(verifyViewAsToken(token, NOW, "other")).toBeNull();
  });

  it("refuses a changed staff member, trainee or expiry", () => {
    const token = signViewAsToken(STAFF, TRAINEE, EXPIRES, SECRET);
    expect(verifyViewAsToken(withPart(token, 1, OTHER), NOW, SECRET)).toBeNull();
    expect(verifyViewAsToken(withPart(token, 2, OTHER), NOW, SECRET)).toBeNull();
    expect(verifyViewAsToken(withPart(token, 3, String(EXPIRES + 1)), NOW, SECRET)).toBeNull();
  });

  it("never accepts a Weekly report token, nor passes as one", () => {
    const report = signReportToken(TRAINEE, EXPIRES, SECRET);
    expect(verifyViewAsToken(report, NOW, SECRET)).toBeNull();
    expect(verifyReportToken(signViewAsToken(STAFF, TRAINEE, EXPIRES, SECRET), NOW, SECRET)).toBeNull();
  });
});
