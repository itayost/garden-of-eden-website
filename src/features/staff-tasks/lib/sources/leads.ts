import "server-only";

import { typedFrom } from "@/lib/supabase/helpers";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { addDays } from "@/lib/utils/iso-date";
import { OPEN_LEAD_STATUSES } from "@/types/leads";
import type { StaffTask } from "../types";
import {
  leadTasks,
  NEW_LEAD_DAYS,
  waitingLeads,
  type LeadContactRow,
  type LeadFlowRow,
  type LeadRow,
} from "../rules/leads";
import { sinceIsraelDay, type Db } from "./db";

/** A questionnaire answered longer ago than this is no longer a hot lead. */
const HOT_WINDOW_DAYS = 30;


interface LeadRecord extends Omit<LeadRow, "tab_slug"> {
  readonly lead_tabs: { slug: string } | null;
}

/**
 * Leads waiting for a call: the viewer's own (assignedTo), or every lead
 * (null, for an admin). Only leads that came in this week or answered the
 * questionnaire lately are read, so the read stays small.
 */
export async function waitingLeadTasks(
  db: Db,
  assignedTo: string | null,
  today: string,
  section: "mine" | "review",
): Promise<StaffTask[]> {
  const newSince = sinceIsraelDay(addDays(today, -(NEW_LEAD_DAYS - 1)));
  const hotSince = sinceIsraelDay(addDays(today, -(HOT_WINDOW_DAYS - 1)));

  const flowsRead = await readAllPages<LeadFlowRow>(() =>
    db
      .from("lead_flow_responses")
      .select("lead_id, created_at, is_complete")
      .eq("is_complete", true)
      .gte("created_at", hotSince)
      .order("id"),
  );
  if (flowsRead.error) throw new Error(`lead flows: ${flowsRead.error.message}`);
  const answeredIds = [...new Set(flowsRead.data.map((f) => f.lead_id))];

  const select = "id, name, phone, status, assigned_trainer_id, created_at, callback_on, lead_tabs(slug)";
  const scoped = <Q extends { eq(column: string, value: string): Q }>(query: Q) =>
    assignedTo === null ? query : query.eq("assigned_trainer_id", assignedTo);
  const [fresh, answered] = await Promise.all([
    readAllPages<LeadRecord>(() =>
      scoped(typedFrom(db, "leads").select(select).in("status", OPEN_LEAD_STATUSES).gte("created_at", newSince)).order("id"),
    ),
    answeredIds.length === 0
      ? Promise.resolve({ data: [] as LeadRecord[], error: null })
      : readInChunks<LeadRecord>(answeredIds, "id", () =>
          scoped(typedFrom(db, "leads").select(select).in("status", OPEN_LEAD_STATUSES)).order("id"),
        ),
  ]);
  if (fresh.error) throw new Error(`leads: ${fresh.error.message}`);
  if (answered.error) throw new Error(`answered leads: ${answered.error.message}`);

  const byId = new Map<string, LeadRow>();
  for (const record of [...fresh.data, ...answered.data]) {
    const { lead_tabs, ...lead } = record;
    byId.set(lead.id, { ...lead, tab_slug: lead_tabs?.slug ?? null });
  }
  const leads = [...byId.values()];
  if (leads.length === 0) return [];

  const contactsRead = await readInChunks<LeadContactRow>(
    leads.map((l) => l.id),
    "lead_id",
    () => db.from("lead_contact_log").select("lead_id, contact_type, created_at").order("id"),
  );
  if (contactsRead.error) throw new Error(`lead contacts: ${contactsRead.error.message}`);

  return leadTasks(waitingLeads(leads, contactsRead.data, flowsRead.data, today), today, section);
}
