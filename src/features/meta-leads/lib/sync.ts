import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { typedFrom } from "@/lib/supabase/helpers";
import { chunk } from "@/lib/supabase/in-chunks";
import { addAdLead } from "@/lib/leads/add-ad-lead";
import { isPerTabCampaign } from "@/lib/leads/webhook-duplicates";
import { tabByName, tabBySlug } from "@/lib/leads/webhook-tab";
import { getIsraelTime } from "@/lib/utils/israel-time";
import { readFormsWithLeads } from "./graph";
import { leadRowId } from "./lead-row-id";
import { isTestLead, leadTarget, readMetaLead, type MetaForm, type MetaLead } from "./read-lead";

/** How far back a run looks, so a short outage loses no lead. */
export const DEFAULT_DAYS_BACK = 3;
/** Meta keeps a lead for 90 days. */
export const MAX_DAYS_BACK = 90;

type Outcome = "added" | "matched" | "test";
export type MetaLeadsResult =
  | { skipped: "no_token" }
  | { read: number; added: number; matched: number; test: number; failed: number };

interface FormLead {
  form: MetaForm;
  lead: MetaLead;
}

/**
 * Brings the leads of the Page's Meta forms to the leads page: reads what came
 * in over the last days, leaves out what `meta_leads` already holds, and puts
 * the rest where the sheet would (leadTarget, addAdLead), linked by Meta's
 * lead id. A lead the sheet brought first is only linked. Safe to rerun, and
 * to run twice at once. Off until META_LEADS_PAGE_TOKEN is set.
 */
export async function syncMetaLeads(db: SupabaseClient, now: Date, daysBack = DEFAULT_DAYS_BACK): Promise<MetaLeadsResult> {
  const pageToken = process.env.META_LEADS_PAGE_TOKEN?.trim();
  if (!pageToken) return { skipped: "no_token" };

  const forms = await readFormsWithLeads(pageToken, new Date(now.getTime() - daysBack * 86_400_000));
  const all = forms.flatMap(({ form, leads }) => leads.map((lead): FormLead => ({ form, lead })));
  const known = await knownIds(db, all.map(({ lead }) => lead.id));
  const fresh = all
    .filter(({ lead }) => !known.has(lead.id))
    .sort((a, b) => Date.parse(a.lead.created_time) - Date.parse(b.lead.created_time));

  const thisYear = Number(getIsraelTime(now).dateStr.slice(0, 4));
  const outcomes: (Outcome | "failed")[] = [];
  // One at a time: two forms of one family must not both count as new.
  for (const item of fresh) {
    try {
      outcomes.push(await bringLead(db, item, thisYear));
    } catch (error) {
      // Not recorded, so the next run tries it again.
      console.error(`[meta-leads] lead ${item.lead.id} failed:`, error);
      outcomes.push("failed");
    }
  }
  const count = (outcome: Outcome | "failed") => outcomes.filter((o) => o === outcome).length;
  return { read: all.length, added: count("added"), matched: count("matched"), test: count("test"), failed: count("failed") };
}

async function knownIds(db: SupabaseClient, ids: readonly string[]): Promise<Set<string>> {
  const slices = await Promise.all(chunk(ids).map((slice) => typedFrom(db, "meta_leads").select("id").in("id", slice)));
  // Without this list every lead would look new, so stop here.
  const failed = slices.find((slice) => slice.error);
  if (failed) throw new Error(`meta_leads read failed: ${failed.error.message}`);
  return new Set(slices.flatMap((slice) => (slice.data as { id: string }[]).map((row) => row.id)));
}

async function bringLead(db: SupabaseClient, { form, lead }: FormLead, thisYear: number): Promise<Outcome> {
  if (isTestLead(lead)) {
    await record(db, form, lead, "test", null);
    return "test";
  }
  const target = leadTarget(form);
  const byName = "tabName" in target;
  const tab = byName ? await tabByName(db, target.tabName) : await tabBySlug(db, target.slug);
  if ("error" in tab) throw new Error(`lead tab: ${tab.error}`);

  const read = readMetaLead(lead, form, thisYear);
  const rowId = leadRowId(lead.id);
  const result = await addAdLead(db, {
    id: rowId,
    perTab: isPerTabCampaign({ slug: byName ? null : target.slug, byName }),
    tabId: tab.tabId,
    phone: read.phone,
    name: read.name,
    fields: {
      is_from_haifa: read.isFromHaifa,
      source: lead.is_organic ? "organic" : "paid",
      preferred_location: read.preferredLocation,
      birth_year: read.birthYear,
      additional_info: read.additionalInfo,
    },
  });
  if (result.status === "failed") throw new Error("the lead was not added");
  // The row may be there from a run that stopped before recording it.
  const outcome = result.leadId === rowId ? "added" : "matched";
  await record(db, form, lead, outcome, result.leadId);
  return outcome;
}

async function record(db: SupabaseClient, form: MetaForm, lead: MetaLead, outcome: Outcome, leadId: string | null) {
  const { error } = await typedFrom(db, "meta_leads").upsert(
    {
      id: lead.id,
      lead_id: leadId,
      outcome,
      form_id: form.id,
      form_name: form.name ?? null,
      ad_id: lead.ad_id ?? null,
      ad_name: lead.ad_name ?? null,
      adset_id: lead.adset_id ?? null,
      adset_name: lead.adset_name ?? null,
      campaign_id: lead.campaign_id ?? null,
      campaign_name: lead.campaign_name ?? null,
      platform: lead.platform ?? null,
      is_organic: lead.is_organic ?? false,
      submitted_at: lead.created_time,
    },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) throw new Error(`meta_leads write failed: ${error.message}`);
}
