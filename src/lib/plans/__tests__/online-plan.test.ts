import { describe, expect, it } from "vitest";
import { onlinePlanOf } from "../online-plan";
import type { QueuePlan } from "../plan-queue";

const TODAY = "2026-12-22";
const ONLINE = new Set(["online"]);

const plan = (id: string, notBefore: string, over: Partial<QueuePlan> = {}): QueuePlan => ({
  id,
  kind: "addon",
  status: "active",
  branchId: "online",
  sessionsTotal: null,
  durationDays: 30,
  notBefore,
  fixedEndsOn: null,
  createdAt: `${notBefore}T00:00:00Z`,
  ...over,
});

const named = (...plans: QueuePlan[]) => {
  const online = onlinePlanOf(plans, ONLINE, TODAY);
  return online && { id: online.shown.plan.id, status: online.status, endsOn: online.endsOn, live: online.live };
};

describe("onlinePlanOf", () => {
  it("names the plan running today by its own days", () => {
    expect(named(plan("a", "2026-12-10"))).toEqual({ id: "a", status: "active", endsOn: "2027-01-08", live: true });
  });
  it("is ending soon only when nothing follows", () => {
    expect(named(plan("a", "2026-11-25"))).toMatchObject({ id: "a", status: "ending_soon" });
    expect(named(plan("a", "2026-11-25"), plan("b", "2026-12-25"))).toMatchObject({ id: "a", status: "active", endsOn: "2027-01-23" });
  });
  it("falls back to the last one that ended", () => {
    expect(named(plan("a", "2026-09-01"), plan("b", "2026-10-01"))).toMatchObject({ id: "b", status: "expired", live: false });
  });
  it("leaves out training plans, add-ons of other branches and plans never sold", () => {
    expect(
      named(
        plan("a", "2026-12-10", { kind: "subscription" }),
        plan("b", "2026-12-10", { branchId: "kiryat-ata" }),
        plan("c", "2026-12-10", { status: "voided" }),
        plan("d", "2026-12-10", { status: "cancelled" }),
      ),
    ).toBeNull();
  });
  it("reads a cancelled plan up to its last day", () => {
    expect(named(plan("a", "2026-12-10", { status: "cancelled", endedOn: TODAY }))).toEqual({
      id: "a",
      status: "cancelled",
      endsOn: TODAY,
      live: true,
    });
  });
});
