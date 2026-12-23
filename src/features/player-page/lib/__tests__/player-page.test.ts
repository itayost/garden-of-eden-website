import { describe, expect, it } from "vitest";
import { sessionCells, sessionLegend } from "../card-sessions";
import { identityParts, initialsOf } from "../identity";
import { playerTabFrom, playerTabSearch } from "../tabs";

describe("playerTabFrom", () => {
  it("reads a known tab and falls back to the overview", () => {
    expect(playerTabFrom("plans")).toBe("plans");
    expect(playerTabFrom("nope")).toBe("overview");
    expect(playerTabFrom(undefined)).toBe("overview");
    expect(playerTabFrom(["plans", "notes"])).toBe("overview");
  });
});

describe("playerTabSearch", () => {
  it("sets the tab, keeps other parameters and leaves the overview bare", () => {
    expect(playerTabSearch("", "notes")).toBe("?tab=notes");
    expect(playerTabSearch("?from=x&tab=notes", "plans")).toBe("?from=x&tab=plans");
    expect(playerTabSearch("?tab=notes", "overview")).toBe("");
  });
});

describe("sessionCells", () => {
  it("draws used, booked and left in that order", () => {
    expect(sessionCells({ used: 2, booked: 1, sessionsLeft: 1 })).toEqual(["used", "used", "booked", "left"]);
  });
  it("draws nothing for a plan sold by time", () => {
    expect(sessionCells({ used: 5, booked: 0, sessionsLeft: null })).toBeNull();
  });
});

describe("sessionLegend", () => {
  it("names one in words and leaves out what is zero, but always says what is left", () => {
    expect(sessionLegend({ used: 0, booked: 1, sessionsLeft: 0 }).map((p) => p.text)).toEqual(["אחד שמור ביומן", "0 נותרו"]);
    expect(sessionLegend({ used: 7, booked: 2, sessionsLeft: 1 }).map((p) => p.text)).toEqual([
      "7 נוצלו",
      "2 שמורים ביומן",
      "אחד נותר",
    ]);
  });
  it("leaves out what is left when the headline says it, not when the headline counts more plans", () => {
    const counts = { used: 7, booked: 1, sessionsLeft: 2 };
    expect(sessionLegend(counts, 2).map((p) => p.kind)).toEqual(["used", "booked"]);
    expect(sessionLegend(counts, 12).map((p) => p.kind)).toEqual(["used", "booked", "left"]);
  });
});

describe("identityParts", () => {
  it("joins what is known", () => {
    expect(
      identityParts({ birthdate: "2013-05-02", position: "ST", club: " הפועל ", phone: "+972501234567", branchNames: ["חיפה"] }),
    ).toEqual({ main: ["שנתון 2013", "חלוץ", "חיפה", "הפועל"], phone: "0501234567" });
  });
  it("leaves out what is missing", () => {
    expect(identityParts({ birthdate: null, position: "??", club: "", phone: null, branchNames: [] })).toEqual({ main: [], phone: null });
  });
});

describe("initialsOf", () => {
  it("takes the first and last words", () => {
    expect(initialsOf("עומר בן לוי")).toBe("על");
    expect(initialsOf("עומר")).toBe("עו");
    expect(initialsOf(null)).toBe("?");
  });
});
