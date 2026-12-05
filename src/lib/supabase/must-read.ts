/**
 * The rule the service-role loaders share: a failed read is logged and thrown
 * with the table's name, so a caller never works on half the rows. Each
 * module names itself in the log line.
 */
import "server-only";

import type { createAdminClient } from "@/lib/supabase/admin";

export type Db = ReturnType<typeof createAdminClient>;

/** A `must(table, result)` for one module: its rows, or a thrown failure. */
export function mustRead(tag: string) {
  return function must<T>(table: string, result: { data: T; error: { message: string } | null }): T {
    if (result.error) {
      console.error(`[${tag}] ${table} read failed:`, result.error.message);
      throw new Error(`[${tag}] ${table} read failed`);
    }
    return result.data;
  };
}
