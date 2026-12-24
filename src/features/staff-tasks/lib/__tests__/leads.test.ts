import { describe, expect, it } from "vitest";
import { leadHref, leadTasks, waitingLeads, type LeadRow } from "../rules/leads";

const TODAY = "2026-12-04";

function lead(id: string, created: string, status = "new"): LeadRow {
  return { id, name: id, phone: null, status, assigned_trainer_id: null, created_at: created, tab_slug: "main", callback_on: null };
}

describe("waitingLeads", () => {
  const leads = [
    lead("answered", "2026-11-01T10:00:00Z", "in_progress"),
    lead("answered-after-call", "2026-11-01T10:00:00Z", "in_progress"),
    lead("called-after-answer", "2026-11-01T10:00:00Z", "in_progress"),
    lead("fresh", "2026-12-02T10:00:00Z"),
    lead("fresh-messaged", "2026-12-03T10:00:00Z"),
    lead("fresh-called", "2026-12-03T10:00:00Z"),
    lead("old", "2026-11-20T10:00:00Z"),
    lead("closed", "2026-12-03T10:00:00Z", "closed"),
  ];
  const contacts = [
    { lead_id: "answered-after-call", contact_type: "call", created_at: "2026-11-30T10:00:00Z" },
    { lead_id: "called-after-answer", contact_type: "call", created_at: "2026-12-02T10:00:00Z" },
    { lead_id: "fresh-messaged", contact_type: "message_sent", created_at: "2026-12-03T10:01:00Z" },
    { lead_id: "fresh-called", contact_type: "whatsapp", created_at: "2026-12-03T11:00:00Z" },
  ];
  const flows = [
    { lead_id: "answered", created_at: "2026-12-02T09:00:00Z", is_complete: true },
    { lead_id: "answered-after-call", created_at: "2026-12-01T09:00:00Z", is_complete: true },
    { lead_id: "called-after-answer", created_at: "2026-12-01T09:00:00Z", is_complete: true },
    { lead_id: "old", created_at: "2026-12-03T09:00:00Z", is_complete: false },
    { lead_id: "closed", created_at: "2026-12-03T12:00:00Z", is_complete: true },
  ];

  it("finds hot leads: a finished questionnaire after the last talk, oldest first", () => {
    expect(waitingLeads(leads, contacts, flows, TODAY).hot.map((l) => l.id)).toEqual([
      "answered-after-call",
      "answered",
    ]);
  });

  it("finds this week's new leads nobody talked to; a system message is not talking", () => {
    expect(waitingLeads(leads, contacts, flows, TODAY).fresh.map((l) => l.id)).toEqual(["fresh", "fresh-messaged"]);
  });

  it("leaves a lead with a reminder to the callbacks task", () => {
    const promised = leads.map((l) => ({ ...l, callback_on: "2026-12-20" }));
    expect(waitingLeads(promised, contacts, flows, TODAY)).toEqual({ hot: [], fresh: [] });
  });
});

describe("leadTasks", () => {
  it("makes a late hot task and a new-leads task", () => {
    const waiting = {
      hot: [{ id: "a", name: "רון", phone: "0501234567", tabSlug: "main", since: "2026-12-02T09:00:00Z" }],
      fresh: [
        { id: "b", name: "b", phone: null, tabSlug: null, since: "2026-12-03T09:00:00Z" },
        { id: "c", name: "c", phone: null, tabSlug: null, since: "2026-12-04T09:00:00Z" },
      ],
    };
    const [hot, fresh] = leadTasks(waiting, TODAY, "mine");
    expect([hot.tone, hot.dueLabel, hot.title]).toEqual(["late", "ממתין 2 ימים", "רון ענה לשאלון בוואטסאפ ולא קיבל שיחה"]);
    expect(hot.href).toBe("/admin/leads?tab=main&q=0501234567");
    expect([fresh.tone, fresh.title, fresh.items.length]).toEqual(["soon", "2 לידים מהשבוע בלי שיחה ראשונה", 2]);
  });

  it("searches by name when there is no phone", () => {
    expect(leadHref({ name: "דנה כ", phone: null, tabSlug: null })).toBe("/admin/leads?q=%D7%93%D7%A0%D7%94+%D7%9B");
  });
});
