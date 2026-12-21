import { describe, expect, it } from "vitest";
import { botSilence, heldForStaff, switchRows, testPhonesFrom, type GateInput } from "../gate";

const BRANCH_A = "11111111-1111-4111-8111-111111111111";
const BRANCH_B = "22222222-2222-4222-8222-222222222222";

const base: GateInput = {
  mode: "bot",
  phone: "972501234567",
  branchIds: [],
  activeBranchIds: [BRANCH_A, BRANCH_B],
  switches: [{ branchId: null, enabled: true }],
  testPhones: null,
};

describe("botSilence", () => {
  it("answers a conversation with no branch while the global switch is on", () => {
    expect(botSilence(base)).toBeNull();
  });

  it("stays silent while staff handle the conversation", () => {
    expect(botSilence({ ...base, mode: "staff" })).toBe("staff_mode");
  });

  it("stays silent with the global switch turned off", () => {
    expect(botSilence({ ...base, switches: [{ branchId: null, enabled: false }] })).toBe("switched_off");
  });

  it("answers while no switch was ever turned (a missing row is on)", () => {
    expect(botSilence({ ...base, switches: [] })).toBeNull();
    expect(botSilence({ ...base, switches: [], branchIds: [BRANCH_A, BRANCH_B] })).toBeNull();
  });

  it("stays silent when any branch of the conversation is turned off", () => {
    const switches = [
      { branchId: null, enabled: true },
      { branchId: BRANCH_B, enabled: false },
    ];
    expect(botSilence({ ...base, switches, branchIds: [BRANCH_A] })).toBeNull();
    expect(botSilence({ ...base, switches, branchIds: [BRANCH_A, BRANCH_B] })).toBe("switched_off");
  });

  it("does not check an inactive branch, which has no switch", () => {
    const switches = [
      { branchId: null, enabled: true },
      { branchId: BRANCH_B, enabled: false },
    ];
    expect(botSilence({ ...base, switches, branchIds: [BRANCH_A, BRANCH_B], activeBranchIds: [BRANCH_A] })).toBeNull();
  });

  it("answers only the test numbers while the list is set", () => {
    expect(botSilence({ ...base, testPhones: new Set(["972501234567"]) })).toBeNull();
    expect(botSilence({ ...base, testPhones: new Set(["972509999999"]) })).toBe("not_test_phone");
  });
});

describe("testPhonesFrom", () => {
  it("is null when unset or empty, so everyone may be answered", () => {
    expect(testPhonesFrom(undefined)).toBeNull();
    expect(testPhonesFrom(" , ")).toBeNull();
  });

  it("reads numbers in any common format as WhatsApp ids", () => {
    expect([...testPhonesFrom("050-123-4567, +972521112222 0539998888")!]).toEqual([
      "972501234567",
      "972521112222",
      "972539998888",
    ]);
  });

  it("answers nobody when no number on the list is valid", () => {
    expect(testPhonesFrom("abc")!.size).toBe(0);
  });
});

describe("switchRows", () => {
  it("lists the global switch first, a missing row as on", () => {
    expect(
      switchRows([{ branchId: BRANCH_A, enabled: false }], [
        { id: BRANCH_A, name: "חיפה" },
        { id: BRANCH_B, name: "קריית אתא" },
      ]),
    ).toEqual([
      { branchId: null, label: "כל הבוט", enabled: true },
      { branchId: BRANCH_A, label: "חיפה", enabled: false },
      { branchId: BRANCH_B, label: "קריית אתא", enabled: true },
    ]);
  });
});

describe("heldForStaff", () => {
  const NOW = new Date("2026-12-20T17:46:00Z");
  const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 60 * 60 * 1000).toISOString();

  it("keeps a conversation staff wrote in today with staff, even after it was marked handled", () => {
    // 20.12: the bot handed off at 11:12, staff wrote at 11:14, a photo came at 19:46.
    expect(heldForStaff({ lastStaffMessageAt: hoursAgo(8.5), lastHandoffAt: hoursAgo(8.5), now: NOW })).toBe(true);
  });

  it("keeps a conversation the bot handed off today with staff, even with no staff message", () => {
    expect(heldForStaff({ lastStaffMessageAt: null, lastHandoffAt: hoursAgo(3), now: NOW })).toBe(true);
  });

  it("gives the conversation back to the bot a day after staff last took part", () => {
    expect(heldForStaff({ lastStaffMessageAt: hoursAgo(25), lastHandoffAt: hoursAgo(26), now: NOW })).toBe(false);
  });

  it("holds while either one is within the day", () => {
    expect(heldForStaff({ lastStaffMessageAt: hoursAgo(2), lastHandoffAt: hoursAgo(30), now: NOW })).toBe(true);
    expect(heldForStaff({ lastStaffMessageAt: hoursAgo(30), lastHandoffAt: hoursAgo(23.9), now: NOW })).toBe(true);
  });

  it("leaves a conversation staff never took part in to the bot", () => {
    expect(heldForStaff({ lastStaffMessageAt: null, lastHandoffAt: null, now: NOW })).toBe(false);
  });

  it("never holds on a time it cannot read", () => {
    expect(heldForStaff({ lastStaffMessageAt: "not a time", lastHandoffAt: null, now: NOW })).toBe(false);
  });
});
