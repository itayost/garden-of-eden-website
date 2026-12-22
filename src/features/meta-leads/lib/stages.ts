import { israelToday } from "@/lib/utils/tasks";

/** The stages Meta is told about, in the order a lead passes them. */
export type LeadStage = "lead" | "serious_lead" | "customer";

/** What the site knows of one lead that came from a Meta form. */
export interface LeadProgress {
  /** When the family sent Meta's form. */
  submittedAt: string;
  /** When the site took the lead in. */
  receivedAt: string;
  /** Finished WhatsApp questionnaires. */
  answeredAt: readonly string[];
  /** When staff marked the lead closed; null while it is not. */
  closedAt: string | null;
  /** Paid orders of the family. */
  sales: readonly LeadSale[];
}

export interface LeadSale {
  paidAt: string;
  /** The Israel day of an Arbox purchase, whose hour is not known; null for a sale of the site. */
  arboxDay: string | null;
  /** When the site knew of it. */
  recordedAt: string;
}

export interface ReachedStage {
  stage: LeadStage;
  at: Date;
}

/** Meta takes an event up to 7 days after it happened; an hour is kept spare. */
const REPORTABLE_MS = 7 * 86_400_000 - 3_600_000;

/**
 * The stages a lead has reached and when. A customer is a lead staff closed or
 * whose family paid; a serious lead answered the WhatsApp questionnaire, or
 * bought without it (Meta wants every stage before the last one too). Only
 * what happened after the form was sent counts, so a family that was already
 * a customer is not credited to the ad.
 */
export function reachedStages(lead: LeadProgress): ReachedStage[] {
  const submitted = Date.parse(lead.submittedAt);
  const received = Math.max(submitted, Date.parse(lead.receivedAt));
  // No stage may come before the one it follows.
  const firstAfterForm = (times: readonly number[]) => {
    const after = times.filter((time) => time >= submitted);
    return after.length > 0 ? Math.max(received, Math.min(...after)) : null;
  };

  const submittedDay = israelToday(new Date(submitted));
  const sales = lead.sales
    .filter(({ paidAt, arboxDay }) => (arboxDay === null ? Date.parse(paidAt) >= submitted : arboxDay >= submittedDay))
    // An Arbox purchase of the form's own day may have been recorded before it.
    .map(({ recordedAt }) => Math.max(submitted, Date.parse(recordedAt)));
  const customer = firstAfterForm([...(lead.closedAt ? [Date.parse(lead.closedAt)] : []), ...sales]);
  const answered = firstAfterForm(lead.answeredAt.map((time) => Date.parse(time)));
  const serious = firstAfterForm([answered, customer].filter((time) => time !== null));

  return [
    { stage: "lead" as const, at: new Date(received) },
    ...(serious !== null ? [{ stage: "serious_lead" as const, at: new Date(serious) }] : []),
    ...(customer !== null ? [{ stage: "customer" as const, at: new Date(customer) }] : []),
  ];
}

/** The reached stages Meta was not told of yet and still accepts. */
export function stagesToReport(lead: LeadProgress, sent: ReadonlySet<LeadStage>, now: Date): ReachedStage[] {
  return reachedStages(lead).filter(
    ({ stage, at }) => !sent.has(stage) && now.getTime() - at.getTime() <= REPORTABLE_MS,
  );
}

/**
 * The request body for one stage, in Meta's format for lead reports. It names
 * the lead only by Meta's own lead id: no name, phone or anything on the
 * child. The id goes in as a bare number, written as text because it can pass
 * what a JavaScript number holds.
 */
export function stageEventBody(metaLeadId: string, { stage, at }: ReachedStage): string {
  if (!/^\d+$/.test(metaLeadId)) throw new Error("not a Meta lead id");
  const body = JSON.stringify({
    data: [
      {
        event_name: stage,
        event_time: Math.floor(at.getTime() / 1000),
        // A repeated send counts once.
        event_id: `${metaLeadId}-${stage}`,
        action_source: "system_generated",
        user_data: { lead_id: metaLeadId },
        custom_data: { event_source: "crm", lead_event_source: "Garden of Eden website" },
      },
    ],
  });
  return body.replace(`"lead_id":"${metaLeadId}"`, `"lead_id":${metaLeadId}`);
}
