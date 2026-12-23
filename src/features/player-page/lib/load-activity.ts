import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { activityItem, type ActivityItem } from "./activity";
import { loadPlayerPayments } from "./load-plan-records";

export interface ActivityPage {
  /** Newest first. */
  items: ActivityItem[];
  /** How many there are in all. */
  total: number;
}

/**
 * The user's newest `limit` history rows. For Admins only: the caller checks,
 * as RLS would (a Trainer's own read comes back empty). Null when the read failed.
 */
export async function loadActivity(userId: string, limit: number): Promise<ActivityPage | null> {
  const { data, count, error } = await createAdminClient()
    .from("activity_logs")
    .select("id, action, changes, metadata, created_at, actor_name, actor:profiles!activity_logs_actor_id_fkey(full_name)", {
      count: "exact",
    })
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(limit);
  if (error) {
    console.error("loadActivity error:", error);
    return null;
  }

  // Only a registered Plan names its order; without the names the row still says what happened.
  const payments = data.some((row) => row.action === "plan_granted") ? await loadPlayerPayments(userId, null, {}) : null;
  const byOrder = new Map((payments?.paid ?? []).map((payment) => [payment.id, payment]));
  return {
    items: data.map(({ actor_name, actor, ...row }) => activityItem({ ...row, by: actor_name ?? actor?.full_name ?? null }, byOrder)),
    total: count ?? data.length,
  };
}
