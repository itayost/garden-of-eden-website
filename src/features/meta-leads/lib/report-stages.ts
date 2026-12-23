import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { typedFrom } from "@/lib/supabase/helpers";
import { loadTrackedLeads } from "./progress";
import { stageEventBody, stagesToReport, type ReachedStage } from "./stages";

const GRAPH_URL = "https://graph.facebook.com/v27.0";
const SEND_TIMEOUT_MS = 8_000;
/** No send starts after this, so a run ends well inside its route's time. */
const RUN_BUDGET_MS = 80_000;
/** How long after its form a lead is still followed. */
export const FOLLOW_DAYS = 90;

export type LeadStagesResult = { skipped: "not_set" } | { leads: number; due: number; sent: number; failed: number };

/** The dataset for lead reports (not the site pixel's) and its token, or null while they are not set. */
function leadDataset(): { datasetId: string; token: string } | null {
  const datasetId = process.env.META_LEADS_DATASET_ID?.trim();
  const token = process.env.META_LEADS_CAPI_TOKEN?.trim();
  return datasetId && /^\d+$/.test(datasetId) && token ? { datasetId, token } : null;
}

/**
 * Tells Meta how the leads of its forms progress (stages.ts), so its ads can
 * look for families like those who joined. Each stage is sent once and only
 * then recorded, so a failed one is tried again on the next run, for as long
 * as Meta takes it. Off until the dataset and its token are set.
 */
export async function reportLeadStages(db: SupabaseClient, now: Date): Promise<LeadStagesResult> {
  const dataset = leadDataset();
  if (!dataset) return { skipped: "not_set" };

  const leads = await loadTrackedLeads(db, new Date(now.getTime() - FOLLOW_DAYS * 86_400_000));
  const due = leads.flatMap(({ metaLeadId, progress, sent }) =>
    stagesToReport(progress, sent, now).map((reached) => ({ metaLeadId, reached })),
  );

  const deadline = Date.now() + RUN_BUDGET_MS;
  let sent = 0;
  let failed = 0;
  // One at a time: Meta refuses a whole request over one bad lead id.
  for (const { metaLeadId, reached } of due) {
    if (Date.now() > deadline) break;
    try {
      await sendStage(dataset, metaLeadId, reached);
      await recordStage(db, metaLeadId, reached);
      sent += 1;
    } catch (error) {
      console.error(`[meta-lead-stages] ${reached.stage} of lead ${metaLeadId} not reported:`, error);
      failed += 1;
    }
  }
  return { leads: leads.length, due: due.length, sent, failed };
}

async function sendStage({ datasetId, token }: { datasetId: string; token: string }, metaLeadId: string, reached: ReachedStage) {
  const response = await fetch(`${GRAPH_URL}/${datasetId}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: stageEventBody(metaLeadId, reached),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Meta answered ${response.status}: ${(await response.text()).slice(0, 500)}`);
}

async function recordStage(db: SupabaseClient, metaLeadId: string, { stage, at }: ReachedStage) {
  const { error } = await typedFrom(db, "meta_lead_stages").upsert(
    { meta_lead_id: metaLeadId, stage, reached_at: at.toISOString() },
    { onConflict: "meta_lead_id,stage", ignoreDuplicates: true },
  );
  if (error) throw new Error(`meta_lead_stages write failed: ${error.message}`);
}
