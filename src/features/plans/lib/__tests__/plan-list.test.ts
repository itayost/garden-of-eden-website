import { describe, expect, it } from "vitest";
import { countPlansByStatus, nextPlanText, planMarks, planNote, searchPlanList, sortPlanList } from "../plan-list";

const TODAY = "2026-12-23";
const status = <S extends "active" | "ending_soon" | "expired" | "cancelled">(s: S) => s;

describe("sortPlanList", () => {
  it("puts who ends first on top, then the latest ended, then the cancelled", () => {
    const rows = [
      { id: "far", status: status("active"), endsOn: "2027-06-01" },
      { id: "cancelled", status: status("cancelled"), endsOn: "2026-12-20" },
      { id: "old", status: status("expired"), endsOn: "2026-10-01" },
      { id: "near", status: status("active"), endsOn: "2027-01-02" },
      { id: "soon", status: status("ending_soon"), endsOn: "2027-01-14" },
      { id: "recent", status: status("expired"), endsOn: "2026-12-09" },
    ];
    expect(sortPlanList(rows).map((r) => r.id)).toEqual(["soon", "near", "far", "recent", "old", "cancelled"]);
  });
});

describe("searchPlanList", () => {
  const rows = [
    { traineeName: "עומר לוי", guardianName: "מיכל לוי" },
    { traineeName: "נועה ברק", guardianName: null },
  ];
  it("finds by the trainee or the parent, in any word order", () => {
    expect(searchPlanList(rows, "לוי עומר")).toHaveLength(1);
    expect(searchPlanList(rows, "מיכל")).toEqual([rows[0]]);
    expect(searchPlanList(rows, "  ")).toHaveLength(2);
    expect(searchPlanList(rows, "דני")).toEqual([]);
  });
});

it("countPlansByStatus counts every status, zero included", () => {
  expect(countPlansByStatus([{ status: "active" }, { status: "active" }, { status: "expired" }])).toEqual({
    active: 2, ending_soon: 0, expired: 1, cancelled: 0,
  });
});

describe("planMarks", () => {
  const plain = { status: status("active"), frozen: null, agreementId: "a", agreementSigned: true };
  it("says nothing about an ordinary running plan", () => {
    expect(planMarks(plain)).toEqual([]);
    expect(planMarks({ ...plain, agreementId: null, agreementSigned: false })).toEqual([]);
  });
  it("names a freeze instead of an ending, and an unsigned agreement", () => {
    const frozen = { startsOn: "2026-12-14", endsOn: null };
    expect(planMarks({ ...plain, status: "ending_soon", frozen, agreementSigned: false }).map((m) => m.text)).toEqual([
      "מוקפא מ-14.12", "הסכם לא נחתם",
    ]);
    expect(planMarks({ ...plain, frozen: { ...frozen, endsOn: "2026-12-28" } })[0].text).toBe("מוקפא עד 28.12");
  });
  it("marks an ended plan", () => {
    expect(planMarks({ ...plain, status: "expired" })).toEqual([{ text: "פג תוקף", tone: "danger" }]);
  });
});

describe("planNote", () => {
  const base = { status: status("active"), endsOn: "2027-01-20", next: null, queueSessionsLeft: null, shown: { startsOn: "2026-12-01" } };
  it("is quiet for a running plan", () => expect(planNote(base, TODAY)).toBeNull());
  it("names the plan waiting behind first", () => {
    const next = { name: "מנוי חודשי", startsOn: "2027-01-18" };
    expect(planNote({ ...base, next }, TODAY)).toBe("אחריו: מנוי חודשי, מ-18.1.2027");
  });
  it("says how close the end is, by day or by sessions", () => {
    expect(planNote({ ...base, status: "ending_soon", endsOn: "2026-12-25" }, TODAY)).toBe("עוד יומיים");
    expect(planNote({ ...base, status: "ending_soon", endsOn: TODAY }, TODAY)).toBe("מסתיים היום");
    expect(planNote({ ...base, status: "ending_soon", queueSessionsLeft: 1 }, TODAY)).toBe("אימון אחרון");
    expect(planNote({ ...base, status: "ending_soon", queueSessionsLeft: 0 }, TODAY)).toBe("כל האימונים כבר ביומן");
  });
  it("says how long ago it ended and when a paid plan starts", () => {
    expect(planNote({ ...base, status: "expired", endsOn: "2026-12-09" }, TODAY)).toBe("לפני שבועיים");
    expect(planNote({ ...base, status: "expired", endsOn: "2026-12-18" }, TODAY)).toBe("לפני 5 ימים");
    expect(planNote({ ...base, status: "expired", endsOn: "2026-10-23" }, TODAY)).toBe("לפני 8 שבועות");
    expect(planNote({ ...base, status: "expired", endsOn: "2026-08-23" }, TODAY)).toBe("לפני 4 חודשים");
    expect(planNote({ ...base, shown: { startsOn: "2026-12-30" } }, TODAY)).toBe("מתחיל ב-30.12");
  });
});

describe("nextPlanText", () => {
  const next = { name: "כרטיסיית 10 אימונים", startsOn: "2027-01-15" };
  it("adds up two cards", () => {
    expect(nextPlanText({ next, shown: { sessionsLeft: 2 }, queueSessionsLeft: 12 }, TODAY)).toBe(
      "אחריו: כרטיסיית 10 אימונים, מתחיל כשהאימונים ייגמרו, לכל המאוחר ב-15.1.2027. ביחד נותרו 12.",
    );
  });
  it("gives the day behind a plan sold by time", () => {
    expect(nextPlanText({ next, shown: { sessionsLeft: null }, queueSessionsLeft: 10 }, TODAY)).toBe(
      "אחריו: כרטיסיית 10 אימונים, מתחיל ב-15.1.2027.",
    );
    expect(nextPlanText({ next: null, shown: { sessionsLeft: 2 }, queueSessionsLeft: 2 }, TODAY)).toBeNull();
  });
});
