import { describe, expect, it } from "vitest";
import { courseSweepNotice } from "../status";

describe("courseSweepNotice", () => {
  const today = "2026-12-10";

  it("says the read failed when the sweep log could not be read", () => {
    expect(courseSweepNotice(null, today)).toEqual({ kind: "unread" });
  });

  it("says no nightly check has succeeded yet", () => {
    expect(courseSweepNotice({ oldest: null, newest: null }, today)).toEqual({ kind: "never" });
  });

  it("names the day the rule switches on while the first sweep is under a week old", () => {
    expect(courseSweepNotice({ oldest: "2026-12-05", newest: "2026-12-10" }, today)).toEqual({
      kind: "pending",
      ruleOnFrom: "2026-12-12",
    });
  });

  it("is quiet when the last good sweep is 3 days old or newer", () => {
    expect(courseSweepNotice({ oldest: "2026-11-01", newest: "2026-12-07" }, today)).toEqual({ kind: "ok" });
  });

  it("warns when the last good sweep is more than 3 days old", () => {
    expect(courseSweepNotice({ oldest: "2026-11-01", newest: "2026-12-06" }, today)).toEqual({
      kind: "stale",
      lastGood: "2026-12-06",
    });
  });

  it("a stale sweep outranks a pending switch", () => {
    expect(courseSweepNotice({ oldest: "2026-12-04", newest: "2026-12-04" }, "2026-12-09")).toEqual({
      kind: "stale",
      lastGood: "2026-12-04",
    });
  });
});
