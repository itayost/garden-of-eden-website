import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ARBOX_PLACEHOLDER_ILS } from "@/lib/plans/arbox-import-plan";
import { typedFrom } from "@/lib/supabase/helpers";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy, unique } from "@/lib/utils/collections";
import { israelToday } from "@/lib/utils/tasks";
import { normalizePhoneIL } from "@/lib/validations/common";
import type { LeadProgress, LeadStage } from "./stages";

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
  phone: string | null;
  closed_at: string | null;
}
interface OrderRow {
  id: string;
  profile_id: string | null;
  payer_phone: string | null;
  login_phone: string | null;
  arbox_purchased_on: string | null;
  paid_at: string;
  created_at: string;
}
interface ProfileRow {
  id: string;
  phone: string | null;
  guardian_phone: string | null;
}
type Sale = LeadProgress["sales"][number];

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
  const [leads, answers, sent, salesByPhone] = await Promise.all([
    readInChunks<LeadRow>(leadIds, "id", () => typedFrom(db, "leads").select("id, phone, closed_at").order("id")),
    readInChunks<{ lead_id: string; created_at: string }>(leadIds, "lead_id", () =>
      typedFrom(db, "lead_flow_responses").select("lead_id, created_at").eq("is_complete", true).order("id"),
    ),
    readInChunks<{ meta_lead_id: string; stage: LeadStage }>(
      metaLeads.map(({ id }) => id),
      "meta_lead_id",
      () => typedFrom(db, "meta_lead_stages").select("meta_lead_id, stage").order("meta_lead_id").order("stage"),
    ),
    loadSalesByPhone(db, since),
  ]);
  const leadById = new Map(rows(leads, "leads").map((lead) => [lead.id, lead]));
  const answersByLead = groupBy(rows(answers, "lead_flow_responses"), ({ lead_id }) => lead_id);
  const sentByLead = groupBy(rows(sent, "meta_lead_stages"), ({ meta_lead_id }) => meta_lead_id);

  return metaLeads.map(({ id, lead_id, submitted_at, created_at }) => {
    const lead = lead_id ? leadById.get(lead_id) : undefined;
    const phone = normalizePhoneIL(lead?.phone);
    return {
      metaLeadId: id,
      progress: {
        submittedAt: submitted_at,
        receivedAt: created_at,
        answeredAt: (lead ? (answersByLead.get(lead.id) ?? []) : []).map((answer) => answer.created_at),
        closedAt: lead?.closed_at ?? null,
        sales: phone ? (salesByPhone.get(phone) ?? []) : [],
      },
      sent: new Set((sentByLead.get(id) ?? []).map(({ stage }) => stage)),
    };
  });
}

/**
 * Paid orders since `since` by every phone that may be the lead's: the payer's,
 * the login phone, and the trainee's own and parent's phone. A Plan given free
 * is no sale, nor is an Arbox purchase with no known price.
 */
async function loadSalesByPhone(db: SupabaseClient, since: Date): Promise<Map<string, Sale[]>> {
  const orders = rows(
    await readAllPages<OrderRow>(() =>
      typedFrom(db, "orders")
        .select("id, profile_id, payer_phone, login_phone, arbox_purchased_on, paid_at, created_at")
        .eq("status", "paid")
        .gt("amount_ils", ARBOX_PLACEHOLDER_ILS)
        .gte("paid_at", since.toISOString())
        .order("id"),
    ),
    "orders",
  );
  const profiles = rows(
    await readInChunks<ProfileRow>(
      unique(orders.flatMap(({ profile_id }) => (profile_id ? [profile_id] : []))),
      "id",
      () => typedFrom(db, "profiles").select("id, phone, guardian_phone").order("id"),
    ),
    "profiles",
  );
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));

  const pairs = orders.flatMap((order) => {
    const profile = order.profile_id ? profileById.get(order.profile_id) : undefined;
    const sale: Sale = {
      day: order.arbox_purchased_on ?? israelToday(new Date(order.paid_at)),
      // An Arbox purchase is known only once the nightly import made its order.
      recordedAt: Date.parse(order.paid_at) > Date.parse(order.created_at) ? order.paid_at : order.created_at,
    };
    const phones = [order.payer_phone, order.login_phone, profile?.phone, profile?.guardian_phone];
    return unique(phones.map(normalizePhoneIL).filter((phone) => phone !== null)).map((phone) => ({ phone, sale }));
  });
  return new Map([...groupBy(pairs, ({ phone }) => phone)].map(([phone, found]) => [phone, found.map(({ sale }) => sale)]));
}

/** The rows of a read, or a throw: a stage must not be judged on half the facts. */
function rows<Row>({ data, error }: { data: Row[]; error: { message: string } | null }, table: string): Row[] {
  if (error) throw new Error(`${table} read failed: ${error.message}`);
  return data;
}
