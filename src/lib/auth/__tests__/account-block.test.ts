import { describe, expect, test } from "vitest";
import { isAccountBlocked, isSessionCookie } from "../account-block";

const live = { role: "trainee", is_active: true, deleted_at: null };

describe("isAccountBlocked", () => {
  test("lets every active account in", () => {
    for (const role of ["trainee", "trainer", "admin"]) {
      expect(isAccountBlocked({ ...live, role })).toBe(false);
    }
  });

  test("blocks a trainer or admin who was switched off", () => {
    expect(isAccountBlocked({ ...live, role: "trainer", is_active: false })).toBe(true);
    expect(isAccountBlocked({ ...live, role: "admin", is_active: false })).toBe(true);
  });

  test("a switched-off trainee still signs in", () => {
    expect(isAccountBlocked({ ...live, is_active: false })).toBe(false);
  });

  test("blocks a deleted user of any role, active or not", () => {
    const deleted_at = "2026-12-01T10:00:00Z";
    for (const role of ["trainee", "trainer", "admin", null]) {
      expect(isAccountBlocked({ role, is_active: true, deleted_at })).toBe(true);
    }
  });

  test("a missing flag does not lock staff out", () => {
    expect(isAccountBlocked({ ...live, role: "trainer", is_active: null })).toBe(false);
  });
});

describe("isSessionCookie", () => {
  test("matches the session in one piece or in chunks, and nothing else", () => {
    expect(isSessionCookie("sb-abcd-auth-token")).toBe(true);
    expect(isSessionCookie("sb-abcd-auth-token.1")).toBe(true);
    expect(isSessionCookie("sb-abcd-auth-token-code-verifier")).toBe(false);
    expect(isSessionCookie("sidebar_state")).toBe(false);
  });
});
