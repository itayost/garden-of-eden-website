import "server-only";

import type { createAdminClient } from "@/lib/supabase/admin";
import { addDays } from "@/lib/utils/iso-date";

/** The service-role client: every source runs behind verifyAdminOrTrainer() in loadStaffBoard(). */
export type Db = ReturnType<typeof createAdminClient>;

/**
 * A timestamp a day before an Israel date begins, so a read by UTC time
 * never loses the first hours of that day; the rules then filter by Israel day.
 */
export function sinceIsraelDay(date: string): string {
  return `${addDays(date, -1)}T00:00:00Z`;
}

/** Throws the read's error so the runner can report the source as failed. */
export function rowsOrThrow<Row>(result: { data: Row[] | null; error: { message: string } | null }, what: string): Row[] {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data ?? [];
}
