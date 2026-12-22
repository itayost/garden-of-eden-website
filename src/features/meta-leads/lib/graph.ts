import "server-only";
import type { MetaForm, MetaLead } from "./read-lead";

const GRAPH_URL = "https://graph.facebook.com/v27.0";
const READ_TIMEOUT_MS = 20_000;
const LEAD_FIELDS =
  "id,created_time,field_data,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,platform,is_organic";
const FORMS_PER_PAGE = 100;
/** The most leads read from one form at once, newest first. */
const LEADS_PER_FORM = 100;

export interface FormWithLeads extends MetaForm {
  leads?: { data: MetaLead[] };
}

/** Every form of the Page with the leads it got since `since`, in one request. Throws when Meta refuses. */
export async function readFormsWithLeads(pageToken: string, since: Date): Promise<FormWithLeads[]> {
  const after = JSON.stringify([
    { field: "time_created", operator: "GREATER_THAN", value: Math.floor(since.getTime() / 1000) },
  ]);
  const query = new URLSearchParams({
    fields: `id,name,questions,leads.limit(${LEADS_PER_FORM}).filtering(${after}){${LEAD_FIELDS}}`,
    limit: String(FORMS_PER_PAGE),
  });
  // With a Page token, "me" is the Page.
  const response = await fetch(`${GRAPH_URL}/me/leadgen_forms?${query}`, {
    headers: { Authorization: `Bearer ${pageToken}` },
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as {
    data?: FormWithLeads[];
    paging?: { next?: string };
    error?: { message?: string; code?: number };
  } | null;
  if (!response.ok || !body?.data) {
    throw new Error(`Meta forms read failed: ${response.status} ${body?.error?.code ?? ""} ${body?.error?.message ?? ""}`);
  }
  if (body.paging?.next) console.error(`[meta-leads] more than ${FORMS_PER_PAGE} forms; the rest were not read`);
  for (const form of body.data) {
    if (form.leads?.data.length === LEADS_PER_FORM) {
      console.error(`[meta-leads] form ${form.id} has ${LEADS_PER_FORM} or more new leads; older ones may be missing`);
    }
  }
  return body.data;
}
