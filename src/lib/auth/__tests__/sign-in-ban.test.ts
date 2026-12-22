import { describe, expect, test, vi } from "vitest";
import { signInBanChange } from "../sign-in-ban";

vi.mock("server-only", () => ({}));

const trainer = { role: "trainer", is_active: true, deleted_at: null };
const off = { ...trainer, is_active: false };

describe("signInBanChange", () => {
  test("bans staff who are switched off and frees them when switched on", () => {
    expect(signInBanChange(trainer, off)).toEqual({ ban_duration: "876000h" });
    expect(signInBanChange(off, trainer)).toEqual({ ban_duration: "none" });
  });

  test("follows a role change of a switched-off account", () => {
    const trainee = { ...off, role: "trainee" };
    expect(signInBanChange(off, trainee)).toEqual({ ban_duration: "none" });
    expect(signInBanChange(trainee, off)).toEqual({ ban_duration: "876000h" });
  });

  test("changes nothing when the block does not move", () => {
    const deleted = { ...trainer, deleted_at: "2026-12-01T10:00:00Z" };
    expect(signInBanChange(trainer, { ...trainer, role: "admin" })).toEqual({});
    expect(signInBanChange({ ...deleted, is_active: false }, deleted)).toEqual({});
  });
});
