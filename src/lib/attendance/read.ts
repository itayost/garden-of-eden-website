/**
 * What the attendance loaders share: the service-role client type and the
 * rule that a failed read throws with the table's name, so a caller never
 * works on half the rows.
 */
import "server-only";

import type { createAdminClient } from "@/lib/supabase/admin";

export type Db = ReturnType<typeof createAdminClient>;

/** The rows of a finished read, or a logged and thrown failure naming the table. */
export function must<T>(table: string, result: { data: T; error: { message: string } | null }): T {
  if (result.error) {
    console.error(`[attendance] ${table} read failed:`, result.error.message);
    throw new Error(`Attendance: ${table} read failed`);
  }
  return result.data;
}
