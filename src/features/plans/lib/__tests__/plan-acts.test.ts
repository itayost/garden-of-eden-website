import { describe, expect, it } from "vitest";
import { planActs } from "../plan-acts";
import type { PlanActsRow } from "../plan-list";

const card: PlanActsRow["plan"] = {
  id: "p1", kind: "session_card", status: "active", ended_on: null, ends_on: "2027-01-20", sessions_total: 10, freezes: [],
};
const keys = (plan: Partial<PlanActsRow["plan"]>) => planActs({ plan: { ...card, ...plan } }).map((act) => act.key);

describe("planActs", () => {
  it("offers everything on a running card", () => {
    expect(keys({})).toEqual(["extend", "adjust", "freeze", "early_end", "cancel", "void"]);
  });
  it("has no balance to correct on a plan sold by time", () => {
    expect(keys({ sessions_total: null })).not.toContain("adjust");
  });
  it("offers to end an open freeze instead of a second one", () => {
    const freezes = [{ id: "f1", startsOn: "2026-12-14", endsOn: null }];
    expect(keys({ freezes })).toEqual(["thaw", "extend", "adjust", "early_end", "cancel", "void"]);
  });
  it("leaves the queue's acts out for an add-on", () => {
    expect(keys({ kind: "addon" })).toEqual(["extend", "adjust", "cancel", "void"]);
  });
  it("has nothing for a plan that was ended or voided", () => {
    expect(keys({ ended_on: "2026-12-01" })).toEqual([]);
    expect(keys({ status: "voided" })).toEqual([]);
  });
});
