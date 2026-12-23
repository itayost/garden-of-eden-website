import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Links every lead to the trainees on its phone that it is not linked to yet
 * (`link_leads_by_phone`). The database links as rows are written; this
 * nightly rerun catches what a trigger missed. Returns how many it added.
 */
export async function relinkLeads(db: SupabaseClient): Promise<number> {
  const { data, error } = await db.rpc("link_leads_by_phone");
  if (error) throw new Error(`link_leads_by_phone failed: ${error.message}`);
  return Number(data ?? 0);
}
