import { describe, expect, it } from "vitest";
import { reachedStages, stageEventBody, stagesToReport, type LeadProgress } from "../stages";

const lead = (over: Partial<LeadProgress> = {}): LeadProgress => ({
  submittedAt: "2026-12-20T10:00:00Z",
  receivedAt: "2026-12-20T10:03:00Z",
  answeredAt: [],
  closedAt: null,
  sales: [],
  ...over,
});
const summary = (progress: LeadProgress) => reachedStages(progress).map(({ stage, at }) => `${stage} ${at.toISOString()}`);

describe("reachedStages", () => {
  it("reports a new lead at the time the site took it in", () => {
    expect(summary(lead())).toEqual(["lead 2026-12-20T10:03:00.000Z"]);
  });

  it("is serious once the questionnaire is answered", () => {
    expect(summary(lead({ answeredAt: ["2026-12-20T12:00:00Z", "2026-12-20T11:00:00Z"] }))).toEqual([
      "lead 2026-12-20T10:03:00.000Z",
      "serious_lead 2026-12-20T11:00:00.000Z",
    ]);
  });

  it("never dates a stage before the lead itself", () => {
    // The sheet brought the lead first, so the answer came before Meta's copy.
    expect(summary(lead({ answeredAt: ["2026-12-20T10:01:00Z"] }))[1]).toBe("serious_lead 2026-12-20T10:03:00.000Z");
  });

  it("is a customer when staff closed it, and serious with it", () => {
    expect(summary(lead({ closedAt: "2026-12-22T09:00:00Z" }))).toEqual([
      "lead 2026-12-20T10:03:00.000Z",
      "serious_lead 2026-12-22T09:00:00.000Z",
      "customer 2026-12-22T09:00:00.000Z",
    ]);
  });

  it("is a customer when the family paid, even if staff closed it later", () => {
    const paid = lead({
      answeredAt: ["2026-12-20T11:00:00Z"],
      closedAt: "2026-12-23T09:00:00Z",
      sales: [{ paidAt: "2026-12-21T08:00:00Z", arboxDay: null, recordedAt: "2026-12-21T08:00:00Z" }],
    });
    expect(summary(paid).slice(1)).toEqual([
      "serious_lead 2026-12-20T11:00:00.000Z",
      "customer 2026-12-21T08:00:00.000Z",
    ]);
  });

  it("does not count what happened before the form was sent", () => {
    const old = lead({
      answeredAt: ["2026-10-01T10:00:00Z"],
      closedAt: "2026-10-05T10:00:00Z",
      sales: [{ paidAt: "2026-10-05T10:00:00Z", arboxDay: null, recordedAt: "2026-10-05T10:00:00Z" }],
    });
    expect(summary(old)).toEqual(["lead 2026-12-20T10:03:00.000Z"]);
  });

  it("leaves out an old Arbox purchase imported after the lead came", () => {
    const imported = lead({ sales: [{ paidAt: "2026-12-18T10:00:00Z", arboxDay: "2026-12-18", recordedAt: "2026-12-21T02:00:00Z" }] });
    expect(summary(imported)).toHaveLength(1);
  });

  it("leaves out a payment made earlier on the day of the form", () => {
    const morning = lead({
      sales: [{ paidAt: "2026-12-20T07:00:00Z", arboxDay: null, recordedAt: "2026-12-20T07:00:00Z" }],
    });
    expect(summary(morning)).toHaveLength(1);
  });

  it("takes an Arbox purchase of the form's own day, whose hour is not known", () => {
    const sameDay = lead({
      sales: [{ paidAt: "2026-12-20T07:00:00Z", arboxDay: "2026-12-20", recordedAt: "2026-12-21T02:00:00Z" }],
    });
    expect(summary(sameDay)[2]).toBe("customer 2026-12-21T02:00:00.000Z");
  });

  it("counts the day of the form by Israel time", () => {
    // 23:30 UTC is already the 21st in Israel.
    const late = lead({
      submittedAt: "2026-12-20T23:30:00Z",
      receivedAt: "2026-12-20T23:31:00Z",
      sales: [{ paidAt: "2026-12-20T10:00:00Z", arboxDay: "2026-12-20", recordedAt: "2026-12-21T02:00:00Z" }],
    });
    expect(summary(late)).toHaveLength(1);
  });
});

describe("stagesToReport", () => {
  const closed = lead({ closedAt: "2026-12-27T09:00:00Z" });

  it("leaves out what was sent", () => {
    const due = stagesToReport(closed, new Set(["lead"]), new Date("2026-12-27T10:00:00Z"));
    expect(due.map(({ stage }) => stage)).toEqual(["serious_lead", "customer"]);
  });

  it("leaves out what Meta no longer takes", () => {
    const due = stagesToReport(closed, new Set(), new Date("2026-12-28T10:00:00Z"));
    expect(due.map(({ stage }) => stage)).toEqual(["serious_lead", "customer"]);
  });
});

describe("stageEventBody", () => {
  const reached = { stage: "customer" as const, at: new Date("2026-12-22T09:00:00.900Z") };

  it("follows Meta's format for lead reports", () => {
    expect(JSON.parse(stageEventBody("1234567890123456", reached))).toEqual({
      data: [
        {
          event_name: "customer",
          event_time: 1797930000,
          event_id: "1234567890123456-customer",
          action_source: "system_generated",
          user_data: { lead_id: 1234567890123456 },
          custom_data: { event_source: "crm", lead_event_source: "Garden of Eden website" },
        },
      ],
    });
  });

  it("keeps every digit of a long lead id", () => {
    expect(stageEventBody("99999999999999999", reached)).toContain('"lead_id":99999999999999999}');
  });

  it("refuses an id that is not a number", () => {
    expect(() => stageEventBody('1","x":"', reached)).toThrow();
  });
});
