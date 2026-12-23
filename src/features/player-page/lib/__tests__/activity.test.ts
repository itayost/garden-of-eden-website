import { describe, expect, test } from "vitest";
import { activityItem, mergeActivity, type ActivityLogEntry } from "../activity";
import type { PaymentRow } from "../plan-records";

const entry = (o: Partial<ActivityLogEntry>): ActivityLogEntry => ({
  id: "1",
  action: "user_updated",
  changes: null,
  metadata: null,
  created_at: "2026-12-20T22:30:00Z",
  by: "עדן",
  ...o,
});
const none = new Map<string, PaymentRow>();
const linesOf = (action: string, field: string, old_value: unknown, new_value: unknown) =>
  activityItem(entry({ action, changes: [{ field, old_value, new_value }] }), none).lines;

describe("activityItem", () => {
  test("reads the day and the clock in Israel", () => {
    expect(activityItem(entry({}), none)).toMatchObject({ title: "הפרטים עודכנו", day: "2026-12-21", time: "00:30", by: "עדן" });
  });

  test("only an account switched off or deleted is in colour", () => {
    expect(activityItem(entry({ action: "user_deactivated" }), none).danger).toBe(true);
    expect(activityItem(entry({ action: "user_deleted" }), none).danger).toBe(true);
    expect(activityItem(entry({ action: "plan_cancelled" }), none).danger).toBe(false);
  });

  test("never shows an action's code", () => {
    expect(activityItem(entry({ action: "something_new" }), none).title).toBe("פעולה אחרת");
  });

  test("puts values in words", () => {
    expect(linesOf("user_updated", "phone", "+972501234567", "+972521234567")).toEqual([
      { label: "טלפון", before: "0501234567", after: "0521234567" },
    ]);
    expect(linesOf("user_updated", "guardian_name", null, "מיכל לוי")).toEqual([
      { label: "שם ההורה", before: null, after: "מיכל לוי" },
    ]);
    expect(linesOf("user_updated", "club", "מכבי", null)[0].after).toBe("ריק");
    expect(linesOf("user_updated", "birthdate", null, "2013-05-04")[0].after).toBe("4.5.2013");
    expect(linesOf("age_group_override_changed", "age_group_override", null, "u15")).toEqual([
      { label: "קבוצת גיל", before: "לפי גיל", after: "U15" },
    ]);
  });

  test("leaves out what the title already says", () => {
    expect(linesOf("user_deactivated", "is_active", true, false)).toEqual([]);
  });

  test("reads an access change stored either way", () => {
    const old = activityItem(entry({ action: "access_override_changed", changes: { access_override: "full" } }), none);
    expect(old.lines).toEqual([{ label: "האפליקציה", before: null, after: "הכל פתוח" }]);
    expect(linesOf("access_override_changed", "access_override", "course_only", null)).toEqual([
      { label: "האפליקציה", before: "רק הקורס הדיגיטלי", after: "לפי Arbox" },
    ]);
  });
});

describe("a registered Plan", () => {
  const payment = (o: Partial<PaymentRow>): PaymentRow => ({
    id: "o1",
    amountIls: 1100,
    how: "ביט",
    day: "2026-10-14",
    planName: "כרטיסיית 10 אימונים",
    receiptUrl: null,
    discount: null,
    undone: null,
    ...o,
  });
  const detail = (o: Partial<PaymentRow>) =>
    activityItem(entry({ action: "plan_granted", metadata: { orderId: "o1" } }), new Map([["o1", payment(o)]])).detail;

  test("names it and what was paid", () => {
    expect(detail({})).toBe("כרטיסיית 10 אימונים, ₪1,100 בביט");
    expect(detail({ how: "Arbox" })).toBe("כרטיסיית 10 אימונים, ₪1,100 ב-Arbox");
    expect(detail({ how: "Arbox", amountIls: null })).toBe("כרטיסיית 10 אימונים, ב-Arbox");
    expect(detail({ how: "ללא תשלום", amountIls: 0 })).toBe("כרטיסיית 10 אימונים, ללא תשלום");
  });

  test("says nothing about an order it cannot find", () => {
    expect(activityItem(entry({ action: "plan_granted", metadata: { orderId: "x" } }), none).detail).toBeNull();
  });
});

test("mergeActivity keeps each row once under a newer first page", () => {
  const item = (id: string) => activityItem(entry({ id }), none);
  const merged = mergeActivity([item("3"), item("2")], [item("2"), item("1")]);
  expect(merged.map((i) => i.id)).toEqual(["3", "2", "1"]);
});
