import { describe, it, expect } from "vitest";
import { mergeRetentionReports, type RetentionEntry, type RetentionReportData } from "../retention";
import {
  applyArboxExtensions,
  extendedEndDate,
  type CurrentArboxMembership,
} from "../retention-extensions";

function entry(over: Partial<RetentionEntry>): RetentionEntry {
  return {
    user_id: 1,
    name: "",
    phone: null,
    end_date: "2026-11-30",
    membership_type_name: "מנוי מתקדמים חודש",
    attendance: [null, null, null, null],
    ...over,
  };
}

function report(over: Partial<RetentionReportData>): RetentionReportData {
  return { monthly: [], pro: [], training_card: [], ...over };
}

function current(over: Partial<CurrentArboxMembership>): CurrentArboxMembership {
  return {
    user_id: 1,
    membership_type_name: "מנוי מתקדמים חודש",
    start_date: "2026-10-30",
    end_date: "2026-12-31",
    status: "active",
    ...over,
  };
}

describe("extendedEndDate", () => {
  it("returns the later end day of the same membership", () => {
    expect(extendedEndDate(entry({}), "monthly", [current({})])).toBe("2026-12-31");
  });

  it("finds an extension made after the membership had ended", () => {
    const ended = entry({ end_date: "2026-11-10" });
    expect(
      extendedEndDate(ended, "monthly", [current({ start_date: "2026-10-10", end_date: "2026-12-10" })]),
    ).toBe("2026-12-10");
  });

  it("ignores a renewal that starts after the old end day", () => {
    const ended = entry({ end_date: "2026-11-10" });
    expect(
      extendedEndDate(ended, "monthly", [current({ start_date: "2026-11-11", end_date: "2026-12-10" })]),
    ).toBeNull();
  });

  it("ignores another member, another category, a cancelled row and an end day not later", () => {
    expect(
      extendedEndDate(entry({}), "monthly", [
        current({ user_id: 2 }),
        current({ membership_type_name: "כרטיסייה" }),
        current({ status: "canceled" }),
        current({ end_date: "2026-11-30" }),
      ]),
    ).toBeNull();
  });

  it("accepts a string user id and a date with a time part", () => {
    expect(
      extendedEndDate(entry({}), "monthly", [
        current({ user_id: "1", start_date: "2026-10-30 00:00:00", end_date: "2027-01-15 00:00:00" }),
      ]),
    ).toBe("2027-01-15");
  });

  it("matches a card by its category", () => {
    const card = entry({ membership_type_name: "כרטיסייה" });
    expect(
      extendedEndDate(card, "training_card", [current({ membership_type_name: "כרטיסיית 10 כניסות" })]),
    ).toBe("2026-12-31");
  });

  it("returns null for an entry with no Arbox user id", () => {
    expect(extendedEndDate(entry({ user_id: null }), "monthly", [current({})])).toBeNull();
  });
});

describe("applyArboxExtensions", () => {
  it("shows the new end date on a stored row the fresh pull dropped", () => {
    const stored = report({ monthly: [entry({ user_id: 1, end_date: "2026-11-20" })] });
    const fresh = report({ monthly: [entry({ user_id: 2, end_date: "2026-11-25" })] });

    const result = applyArboxExtensions(
      mergeRetentionReports(stored, fresh),
      fresh,
      [current({ user_id: 1, start_date: "2026-10-20", end_date: "2026-12-20" })],
    );

    expect(result.monthly.map((e) => [e.user_id, e.end_date])).toEqual([
      [1, "2026-12-20"],
      [2, "2026-11-25"],
    ]);
  });

  it("keeps a member who really ended on their stored day", () => {
    const stored = report({ monthly: [entry({ user_id: 1, end_date: "2026-11-05" })] });
    const fresh = report({});

    const result = applyArboxExtensions(mergeRetentionReports(stored, fresh), fresh, []);

    expect(result.monthly[0].end_date).toBe("2026-11-05");
  });

  it("never changes a row the fresh pull returned", () => {
    const fresh = report({ monthly: [entry({ user_id: 1, end_date: "2026-11-25" })] });

    const result = applyArboxExtensions(
      mergeRetentionReports(report({}), fresh),
      fresh,
      [current({ user_id: 1, start_date: "2026-10-01", end_date: "2027-03-01" })],
    );

    expect(result.monthly[0].end_date).toBe("2026-11-25");
  });

  it("is stable on the next refresh and follows a second extension", () => {
    const fresh = report({});
    const once = applyArboxExtensions(
      report({ monthly: [entry({ end_date: "2026-11-30" })] }),
      fresh,
      [current({ end_date: "2026-12-31" })],
    );
    const again = applyArboxExtensions(once, fresh, [current({ end_date: "2026-12-31" })]);
    const extendedAgain = applyArboxExtensions(once, fresh, [current({ end_date: "2027-01-31" })]);

    expect(again.monthly[0].end_date).toBe("2026-12-31");
    expect(extendedAgain.monthly[0].end_date).toBe("2027-01-31");
  });
});
