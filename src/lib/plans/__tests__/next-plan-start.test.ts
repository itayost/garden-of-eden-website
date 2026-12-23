import { describe, expect, it } from "vitest";
import { nextPlanStart, startDay, startLine } from "../next-plan-start";
import type { QueuePlan } from "../plan-queue";

const TODAY = "2026-12-23";

const plan = (overrides: Partial<QueuePlan> = {}): QueuePlan => ({
  id: "current",
  kind: "subscription",
  status: "active",
  branchId: "ka",
  sessionsTotal: null,
  durationDays: 30,
  notBefore: "2026-12-08",
  fixedEndsOn: null,
  createdAt: "2026-12-08T10:00:00Z",
  ...overrides,
});

describe("nextPlanStart", () => {
  it("is today for a Trainee with nothing running", () => {
    expect(nextPlanStart([], [], TODAY)).toEqual({ kind: "today" });
    expect(nextPlanStart([plan({ notBefore: "2026-10-01" })], [], TODAY)).toEqual({ kind: "today" });
  });

  it("is the day after the running Plan", () => {
    expect(nextPlanStart([plan()], [], TODAY)).toEqual({ kind: "on", date: "2027-01-07" });
  });

  it("follows every Plan already waiting", () => {
    const queued = plan({ id: "queued", createdAt: "2026-12-20T10:00:00Z", notBefore: "2026-12-20" });
    expect(nextPlanStart([plan(), queued], [], TODAY)).toEqual({ kind: "on", date: "2027-02-06" });
  });

  it("hangs on the running Card's last session", () => {
    const card = plan({ kind: "session_card", sessionsTotal: 10, durationDays: 98 });
    expect(nextPlanStart([card], [], TODAY)).toEqual({ kind: "after_card", latest: "2027-03-16" });
  });

  it("ignores an Add-on and a voided Plan", () => {
    const addon = plan({ kind: "addon" });
    const voided = plan({ id: "voided", status: "voided" });
    expect(nextPlanStart([addon, voided], [], TODAY)).toEqual({ kind: "today" });
  });
});

describe("startLine", () => {
  it("is only today's date when the Plan starts today", () => {
    expect(startLine("subscription", { kind: "today" }, TODAY)).toEqual({ value: "23/12/2026", note: null });
  });

  it("names the running Plan's last day", () => {
    expect(startLine("term", { kind: "on", date: "2027-01-07" }, TODAY)).toEqual({
      value: "07/01/2027",
      note: "המסלול הנוכחי בתוקף עד 06/01/2027, והחדש מתחיל אחריו.",
    });
  });

  it("says the latest day after a Card", () => {
    expect(startLine("subscription", { kind: "after_card", latest: "2027-03-16" }, TODAY)).toEqual({
      value: "לכל המאוחר ב-16/03/2027",
      note: "המסלול יתחיל בסיום הכרטיסייה הנוכחית, לכל המאוחר ב-16/03/2027.",
    });
  });

  it("starts an Add-on today whatever is running", () => {
    expect(startLine("addon", { kind: "on", date: "2027-01-07" }, TODAY)).toEqual({ value: "23/12/2026", note: null });
    expect(startDay("addon", { kind: "on", date: "2027-01-07" }, TODAY)).toBe(TODAY);
  });
});
