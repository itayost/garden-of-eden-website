import { describe, expect, it } from "vitest";
import { callbackTasks, isCallbackOf, type CallbackRow } from "../rules/callbacks";

// A Thursday.
const TODAY = "2026-12-24";

function row(id: string, on: string, time: string | null = null, over: Partial<CallbackRow> = {}): CallbackRow {
  return {
    id,
    name: id,
    phone: "972500000000",
    tab_slug: "paid",
    callback_on: on,
    callback_time: time,
    callback_note: null,
    callback_set_by: "setter",
    callback_set_at: "2026-12-22T08:00:00+00:00",
    assigned_trainer_id: "owner",
    assigned_trainer: { role: "trainer", is_active: true, deleted_at: null },
    ...over,
  };
}

describe("isCallbackOf", () => {
  it("is the Lead owner's, not the setter's", () => {
    const lead = row("a", TODAY);
    expect([isCallbackOf(lead, "owner"), isCallbackOf(lead, "setter")]).toEqual([true, false]);
  });

  it("goes to whoever set it when there is no owner, or their account is shut out", () => {
    const nobody = row("a", TODAY, null, { assigned_trainer_id: null, assigned_trainer: null });
    const gone = row("b", TODAY, null, { assigned_trainer: { role: "trainer", is_active: false, deleted_at: null } });
    for (const lead of [nobody, gone]) {
      expect([isCallbackOf(lead, "owner"), isCallbackOf(lead, "setter")]).toEqual([false, true]);
    }
  });
});

describe("callbackTasks", () => {
  it("opens what is late and due today, by the hour, a day with no hour last", () => {
    const [due, ...rest] = callbackTasks(
      [
        row("no-hour", TODAY),
        row("afternoon", TODAY, "16:30:00", { callback_note: "אחרי העבודה" }),
        row("noon", TODAY, "13:00:00"),
        row("yesterday", "2026-12-23", "17:00:00"),
      ],
      [],
      TODAY,
      "09:00",
    );
    expect(rest).toEqual([]);
    expect([due.tone, due.dueLabel, due.title, due.listOpen]).toEqual(["late", "אחד באיחור", "4 לידים לחזור אליהם היום", true]);
    expect(due.calls!.map((c) => [c.leadId, c.when, c.late, c.detail])).toEqual([
      ["yesterday", ["אתמול", "17:00"], true, null],
      ["noon", ["13:00"], false, null],
      ["afternoon", ["16:30"], false, "אחרי העבודה"],
      ["no-hour", ["היום"], false, null],
    ]);
    expect(due.calls![0].href).toBe("/admin/leads?tab=paid&lead=yesterday");
  });

  it("turns late once the hour passed", () => {
    const [due] = callbackTasks([row("noon", TODAY, "13:00:00")], [], TODAY, "13:05");
    expect([due.tone, due.dueLabel, due.title]).toEqual(["late", "באיחור", "ליד אחד לחזור אליו היום"]);
    const [early] = callbackTasks([row("noon", TODAY, "13:00:00")], [], TODAY, "12:00");
    expect([early.tone, early.dueLabel]).toEqual(["today", null]);
  });

  it("says when the lead last did not answer, only since the reminder was set", () => {
    const [due] = callbackTasks(
      [row("a", "2026-12-23", "17:00:00", { callback_note: "מחיר" }), row("b", "2026-12-23", "18:00:00")],
      [
        { lead_id: "a", created_at: "2026-12-23T14:00:00+00:00" },
        { lead_id: "a", created_at: "2026-12-23T15:05:00+00:00" },
        { lead_id: "b", created_at: "2026-12-20T15:05:00+00:00" },
      ],
      TODAY,
      "09:00",
    );
    expect(due.calls!.map((c) => c.detail)).toEqual(["לא ענה אתמול ב-17:05 · מחיר", null]);
  });

  it("folds the week ahead into a task of its own", () => {
    const [ahead] = callbackTasks([row("b", "2026-12-28"), row("a", "2026-12-27", "12:00:00")], [], TODAY, "09:00");
    expect([ahead.tone, ahead.listOpen, ahead.title, ahead.detail]).toEqual([
      "soon",
      undefined,
      "2 לידים לחזור אליהם בשבוע הקרוב",
      "הראשון ביום ראשון 27.12, ב-12:00.",
    ]);
    expect(ahead.calls!.map((c) => c.when)).toEqual([["יום ראשון", "12:00"], ["יום שני"]]);
  });

  it("makes no task when nobody waits", () => {
    expect(callbackTasks([], [], TODAY, "09:00")).toEqual([]);
  });
});
