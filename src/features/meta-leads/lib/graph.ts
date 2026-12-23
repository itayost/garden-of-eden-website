import "server-only";
import type { MetaForm, MetaLead } from "./read-lead";

const GRAPH_ORIGIN = "https://graph.facebook.com";
const GRAPH_URL = `${GRAPH_ORIGIN}/v27.0`;
const READ_TIMEOUT_MS = 20_000;
const LEAD_FIELDS =
  "id,created_time,field_data,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,platform,is_organic";
const PER_PAGE = 100;
/** Far past what 90 days hold; stops a run whose pages never end. */
const MAX_PAGES = 50;

interface Page<T> {
  data: T[];
  paging?: { next?: string };
}

export interface FormWithLeads {
  form: MetaForm;
  leads: MetaLead[];
}

/**
 * Every form of the Page with all the leads it got since `since`: one request,
 * plus one for each further page Meta names. Throws when Meta refuses any of
 * them, so a partial read never passes for a whole one.
 */
export async function readFormsWithLeads(pageToken: string, since: Date): Promise<FormWithLeads[]> {
  const after = JSON.stringify([
    { field: "time_created", operator: "GREATER_THAN", value: Math.floor(since.getTime() / 1000) },
  ]);
  const query = new URLSearchParams({
    fields: `id,name,questions,leads.limit(${PER_PAGE}).filtering(${after}){${LEAD_FIELDS}}`,
    limit: String(PER_PAGE),
  });
  // With a Page token, "me" is the Page.
  const first = await readPage<MetaForm & { leads?: Page<MetaLead> }>(`${GRAPH_URL}/me/leadgen_forms?${query}`, pageToken);
  const forms = await allPages(first, pageToken);

  const result: FormWithLeads[] = [];
  for (const { leads, ...form } of forms) {
    result.push({ form, leads: leads ? await allPages(leads, pageToken) : [] });
  }
  return result;
}

/** The rows of `first` and of every page after it. */
async function allPages<T>(first: Page<T>, pageToken: string): Promise<T[]> {
  const pages = [first];
  let next = first.paging?.next;
  while (next) {
    if (pages.length >= MAX_PAGES) throw new Error(`Meta leads read stopped after ${MAX_PAGES} pages`);
    const page = await readPage<T>(next, pageToken);
    pages.push(page);
    next = page.paging?.next;
  }
  return pages.flatMap((page) => page.data);
}

async function readPage<T>(url: string, pageToken: string): Promise<Page<T>> {
  // The token goes to Meta only, wherever a page says the next one is.
  if (new URL(url).origin !== GRAPH_ORIGIN) throw new Error("Meta named a next page outside its own API");
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${pageToken}` },
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | (Partial<Page<T>> & { error?: { message?: string; code?: number } })
    | null;
  if (!response.ok || !body?.data) {
    throw new Error(`Meta forms read failed: ${response.status} ${body?.error?.code ?? ""} ${body?.error?.message ?? ""}`);
  }
  return { data: body.data, paging: body.paging };
}
