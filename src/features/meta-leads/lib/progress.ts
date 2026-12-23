import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ARBOX_PLACEHOLDER_ILS } from "@/lib/plans/arbox-import-plan";
import { typedFrom } from "@/lib/supabase/helpers";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy, unique } from "@/lib/utils/collections";
import type { LeadProgress, LeadSale, LeadStage } from "./stages";

export interface TrackedLead {
  metaLeadId: string;
  progress: LeadProgress;
  sent: ReadonlySet<LeadStage>;
}

interface MetaLeadRow {
  id: string;
  lead_id: string | null;
  submitted_at: string;
  created_at: string;
}
interface LeadRow {
  id: string;
  closed_at: string | null;
}
interface LinkRow {
  lead_id: string;
  profile_id: string;
}
interface OrderRow {
  profile_id: string;
  arbox_purchased_on: string | null;
  paid_at: string;
  created_at: string;
}

/** Every lead of Meta's forms sent since `since` (test leads left out), with how far it got. */
export async function loadTrackedLeads(db: SupabaseClient, since: Date): Promise<TrackedLead[]> {
  const metaLeads = rows(
    await readAllPages<MetaLeadRow>(() =>
      typedFrom(db, "meta_leads")
        .select("id, lead_id, submitted_at, created_at")
        .neq("outcome", "test")
        .gte("submitted_at", since.toISOString())
        .order("id"),
    ),
    "meta_leads",
  );
  if (metaLeads.length === 0) return [];

  const leadIds = unique(metaLeads.flatMap(({ lead_id }) => (lead_id ? [lead_id] : [])));
  const [leads, sent, salesByLead] = await Promise.all([
    readInChunks<LeadRow>(leadIds, "id", () => typedFrom(db, "leads").select("id, closed_at").order("id")),
    readInChunks<{ meta_lead_id: string; stage: LeadStage }>(
      metaLeads.map(({ id }) => id),
      "meta_lead_id",
      () => typedFrom(db, "meta_lead_stages").select("meta_lead_id, stage").order("meta_lead_id").order("stage"),
    ),
    loadSalesByLead(db, leadIds, since),
  ]);
  const leadById = new Map(rows(leads, "leads").map((lead) => [lead.id, lead]));
  const sentByLead = groupBy(rows(sent, "meta_lead_stages"), ({ meta_lead_id }) => meta_lead_id);

  return metaLeads.map(({ id, lead_id, submitted_at, created_at }) => ({
    metaLeadId: id,
    progress: {
      submittedAt: submitted_at,
      receivedAt: created_at,
      closedAt: (lead_id && leadById.get(lead_id)?.closed_at) || null,
      sales: (lead_id && salesByLead.get(lead_id)) || [],
    },
    sent: new Set((sentByLead.get(id) ?? []).map(({ stage }) => stage)),
  }));
}

/**
 * Paid orders since `since` of the trainees linked to each lead (lead_trainees:
 * by phone, or by staff, whose unlinking takes a trainee's orders off the
 * lead). A Plan given free is no sale, nor is an Arbox purchase with no known
 * price.
 */
async function loadSalesByLead(db: SupabaseClient, leadIds: readonly string[], since: Date): Promise<Map<string, LeadSale[]>> {
  const links = rows(
    await readInChunks<LinkRow>(leadIds, "lead_id", () =>
      typedFrom(db, "lead_trainees").select("lead_id, profile_id").is("removed_at", null).order("lead_id").order("profile_id"),
    ),
    "lead_trainees",
  );
  const orders = rows(
    await readInChunks<OrderRow>(unique(links.map(({ profile_id }) => profile_id)), "profile_id", () =>
      typedFrom(db, "orders")
        .select("profile_id, arbox_purchased_on, paid_at, created_at")
        .eq("status", "paid")
        .gt("amount_ils", ARBOX_PLACEHOLDER_ILS)
        .gte("paid_at", since.toISOString())
        .order("id"),
    ),
    "orders",
  );
  const ordersByProfile = groupBy(orders, ({ profile_id }) => profile_id);
  const linksByLead = groupBy(links, ({ lead_id }) => lead_id);
  return new Map(
    [...linksByLead].map(([leadId, linked]) => [
      leadId,
      linked.flatMap(({ profile_id }) => (ordersByProfile.get(profile_id) ?? []).map(toSale)),
    ]),
  );
}

const toSale = (order: OrderRow): LeadSale => ({
  paidAt: order.paid_at,
  arboxDay: order.arbox_purchased_on,
  // An Arbox purchase is known only once the nightly import made its order.
  recordedAt: Date.parse(order.paid_at) > Date.parse(order.created_at) ? order.paid_at : order.created_at,
});

/** The rows of a read, or a throw: a stage must not be judged on half the facts. */
function rows<Row>({ data, error }: { data: Row[]; error: { message: string } | null }, table: string): Row[] {
  if (error) throw new Error(`${table} read failed: ${error.message}`);
  return data;
}
