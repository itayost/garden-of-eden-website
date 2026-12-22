import { describe, expect, it } from "vitest";
import { planGroups, planRowActions, planUse, waitingReason, type PlanRow } from "../plan-rows";

const TODAY = "2026-12-22";

const row = (id: string, overrides: Partial<Omit<PlanRow, "plan">> & { plan?: Partial<PlanRow["plan"]> } = {}): PlanRow => ({
  state: "ended",
  startsOn: "2026-07-01",
  endsOn: "2026-10-10",
  sessionsLeft: null,
  used: 0,
  turnOn: null,
  ...overrides,
  plan: { id, sessionsTotal: 10, notBefore: "2026-07-01", endedOn: null, ...overrides.plan },
});

const ids = (rows: readonly PlanRow[]) => rows.map((r) => r.plan.id);

describe("planGroups", () => {
  it("leaves out the shown plan and splits the rest by where they stand", () => {
    const rows = [
      row("current", { state: "current", endsOn: "2027-01-20" }),
      row("queued", { state: "queued", startsOn: "2027-01-21", endsOn: "2027-07-19" }),
      row("stuck", { state: "never_runs", endsOn: "2027-01-05" }),
      row("online", { state: "addon", endsOn: "2026-12-30" }),
      row("old", { state: "ended" }),
      row("old-online", { state: "addon", endsOn: "2026-11-30" }),
      row("old-stuck", { state: "never_runs", endsOn: "2026-11-05" }),
      row("voided", { state: "voided", endsOn: "2027-02-01" }),
    ];
    const groups = planGroups(rows, "current", TODAY);
    expect(ids(groups.next)).toEqual(["queued", "stuck"]);
    expect(ids(groups.addons)).toEqual(["online"]);
    expect(ids(groups.past)).toEqual(["old", "old-online", "old-stuck", "voided"]);
  });

  it("keeps a running plan when the page names no plan", () => {
    expect(ids(planGroups([row("a", { state: "current", endsOn: "2027-01-20" })], null, TODAY).next)).toEqual(["a"]);
  });
});

describe("waitingReason", () => {
  const queued = row("q", { state: "queued", startsOn: "2027-01-21", endsOn: "2027-07-19" });

  it("says which plan a queued one waits for", () => {
    expect(waitingReason(queued, "current")).toBe("מתחיל כשהמסלול הנוכחי מסתיים");
    expect(waitingReason(queued, "queued")).toBe("מתחיל כשהמסלול שלפניו מסתיים");
  });

  it("says when it waits for its own date", () => {
    expect(waitingReason(row("q", { state: "queued", startsOn: "2027-02-01", plan: { notBefore: "2027-02-01" } }), "current")).toBe(
      "מתחיל בתאריך שנקבע לו",
    );
  });

  it("explains a plan that never runs", () => {
    const stuck = row("s", { state: "never_runs", endsOn: "2027-01-05", turnOn: "2027-01-21" });
    expect(waitingReason(stuck, "current")).toBe(
      "התוקף שלו נגמר לפני שיגיע תורו (21.1.2027). כדי שיופעל צריך לשנות לו את התוקף.",
    );
  });

  it("has nothing to say about a past plan", () => {
    expect(waitingReason(row("p"), null)).toBeNull();
  });
});

describe("planUse", () => {
  it.each([
    [row("p", { used: 10 }), "נוצלו 10 מתוך 10"],
    [row("p", { used: 2, plan: { sessionsTotal: 3 } }), "נוצלו 2 מתוך 3, אחד פג"],
    [row("p", { used: 6 }), "נוצלו 6 מתוך 10, 4 פגו"],
    [row("p", { used: 0 }), "לא נוצל אף אימון מתוך 10"],
    [row("p", { state: "cancelled", used: 6 }), "נוצלו 6 מתוך 10"],
    [row("p", { used: 12, plan: { sessionsTotal: null } }), "היו 12 אימונים"],
    [row("p", { used: 1, plan: { sessionsTotal: null } }), "היה אימון אחד"],
    [row("p", { state: "queued", sessionsLeft: 20, plan: { sessionsTotal: 20 } }), "20 אימונים"],
    [row("p", { state: "queued", sessionsLeft: 19, plan: { sessionsTotal: 20 } }), "20 אימונים, אחד שמור ביומן"],
    [row("p", { state: "queued", plan: { sessionsTotal: null } }), null],
    [row("p", { state: "voided", used: null }), null],
  ])("%#", (plan, text) => {
    expect(planUse(plan)).toBe(text);
  });
});

describe("planRowActions", () => {
  it("offers a correction and a void on a waiting Card", () => {
    expect(planRowActions(row("q", { state: "queued", sessionsLeft: 20 }))).toEqual(["adjust", "void"]);
  });

  it("offers a new end date on a plan that never runs", () => {
    expect(planRowActions(row("s", { state: "never_runs" }))).toEqual(["extend", "void"]);
  });

  it("offers no void the server would refuse", () => {
    expect(planRowActions(row("p", { used: 1 }))).toEqual([]);
    expect(planRowActions(row("p", { state: "voided", used: null }))).toEqual([]);
    expect(planRowActions(row("p", { state: "ended_early", plan: { endedOn: "2026-10-01" } }))).toEqual([]);
  });

  it("offers a void on a past plan nobody trained on", () => {
    expect(planRowActions(row("p", { used: 0 }))).toEqual(["void"]);
  });
});
