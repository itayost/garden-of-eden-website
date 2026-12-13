"use server";

/**
 * What the open chat screen polls: the newest change to any conversation, so
 * it re-reads the page only when something moved. Null when the caller may
 * not use the inbox or the read failed (the screen then simply waits).
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { requireInboxStaff } from "../access";
import { loadInboxVersion } from "../queries";

export async function inboxVersionAction(): Promise<string | null> {
  const access = await requireInboxStaff();
  if ("error" in access) return null;
  try {
    return await loadInboxVersion(createAdminClient());
  } catch {
    return null;
  }
}
