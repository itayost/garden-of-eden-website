import "server-only";

import { callerRetentionScope, loadListedTrainees } from "@/lib/retention/scope";
import { mayWriteRetentionPhone } from "@/lib/retention/visibility";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhoneIL } from "@/lib/validations/common";
import type { RetentionCall } from "./communication";

/** Years of calls for one family; the history shows a few at a time. */
const MAX_CALLS = 100;

/**
 * The retention calls documented under a trainee's own phone or the parent's,
 * for a caller who may see the trainee (checked by the action). A phone that
 * the reports also list under a trainee outside the caller's branches is left
 * out, the call log's own rule. Null when a read failed.
 */
export async function loadTraineeCalls(
  traineeId: string,
  rawPhones: readonly (string | null)[],
): Promise<RetentionCall[] | null> {
  const phones = [...new Set(rawPhones.map((phone) => normalizePhoneIL(phone)).filter((p): p is string => p !== null))];
  if (phones.length === 0) return [];

  const { data, error } = await createAdminClient()
    .from("retention_call_log")
    .select(
      "id, outcome, notes, created_at, trainee_name, trainee_phone, author:profiles!retention_call_log_author_id_fkey(full_name)",
    )
    .in("trainee_phone", phones)
    .order("created_at", { ascending: false })
    .limit(MAX_CALLS);
  if (error) {
    console.error("[calls] load a trainee's calls failed:", error.message);
    return null;
  }

  const readable = await readablePhones(traineeId, [...new Set(data.map((row) => row.trainee_phone))]);
  if (readable === null) return null;
  return data
    .filter((row) => readable.has(row.trainee_phone))
    .map((row) => ({
      id: row.id,
      outcome: row.outcome,
      notes: row.notes,
      authorName: row.author?.full_name ?? null,
      createdAt: row.created_at,
      traineeName: row.trainee_name,
    }));
}

/** The phones whose calls the caller may read. The reports are read only for a trainer, and only when there are calls. */
async function readablePhones(traineeId: string, phones: readonly string[]): Promise<ReadonlySet<string> | null> {
  if (phones.length === 0) return new Set();
  const scope = await callerRetentionScope();
  if (scope === null) return new Set(phones);
  if ("error" in scope) return null;
  const listed = await loadListedTrainees(null, phones);
  if (listed === null) return null;
  // The trainee vouches for a phone no report lists, such as the parent's.
  return new Set(phones.filter((phone) => mayWriteRetentionPhone(phone, [traineeId, ...listed(phone)], scope)));
}
