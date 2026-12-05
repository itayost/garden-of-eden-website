import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAllBranches, loadBranchIdsByProfile } from "@/features/branches/lib/memberships";
import { toBranchOption, type BranchOption } from "@/types/branches";
import { loadPlanStatusesForStaff } from "@/features/plans/lib/actions/staff-plan-badges";
import { isInBranchScope, type BranchScope } from "@/lib/branches/branch-scope";
import { resolveAgeGroup } from "@/lib/age-group-override";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { PLAN_STATUS_LABELS_HE } from "@/types/plans";
import type { Database, Profile } from "@/types/database";
import type { PickerRow, PickerTone } from "../types";

export const PICKER_COLUMNS =
  "id, full_name, phone, birthdate, age_group_override, age_group_override_until, role, deleted_at";

export type PickerProfile = Pick<
  Profile,
  "id" | "full_name" | "phone" | "birthdate" | "age_group_override" | "age_group_override_until" | "role" | "deleted_at"
>;

/** The branches a picker offers: every one for an Admin, else the caller's own. */
export async function pickerBranches(db: SupabaseClient, scope: BranchScope): Promise<BranchOption[]> {
  const branches = (await loadAllBranches(db)).filter((branch) => branch.is_active).map(toBranchOption);
  return scope.kind === "all" ? branches : branches.filter((branch) => scope.ids.includes(branch.id));
}

/**
 * Picker rows for these profiles, in the order given: live Trainees only, in
 * the caller's scope and in the chosen branch when one is set, with their
 * branch names, age group and Plan status.
 */
export async function pickerRows(
  db: SupabaseClient,
  profiles: readonly PickerProfile[],
  scope: BranchScope,
  branchId: string | null,
  limit: number,
): Promise<PickerRow[]> {
  const live = profiles.filter((p) => p.role === "trainee" && p.deleted_at === null);
  if (live.length === 0) return [];

  const [memberships, branches] = await Promise.all([
    loadBranchIdsByProfile(db, live.map((p) => p.id)),
    loadAllBranches(db),
  ]);
  const names = new Map(branches.map((b) => [b.id, toBranchOption(b).nameHe]));

  const visible = live
    .filter((p) => {
      const ids = memberships.get(p.id) ?? [];
      if (!isInBranchScope(scope, ids)) return false;
      return branchId === null || ids.includes(branchId);
    })
    .slice(0, limit);

  const plans = await loadPlanStatusesForStaff(visible.map((p) => p.id));

  return visible.map((p) => {
    const plan = plans[p.id];
    const hasPlan = plan !== undefined && plan.endsOn !== "";
    const tone: PickerTone = !hasPlan
      ? "muted"
      : plan.status === "active"
        ? "ok"
        : plan.status === "ending_soon"
          ? "warn"
          : "muted";
    const planLabel = !hasPlan
      ? "אין תוכנית באתר"
      : plan.sessionsLeft !== null && plan.status !== "expired" && plan.status !== "cancelled"
        ? `נשארו ${plan.sessionsLeft} אימונים`
        : PLAN_STATUS_LABELS_HE[plan.status];
    return {
      id: p.id,
      name: p.full_name || "ללא שם",
      phone: p.phone ? formatPhoneToLocal(p.phone) : null,
      branches: (memberships.get(p.id) ?? []).map((id) => names.get(id)).filter(Boolean).join(", "),
      ageGroup: resolveAgeGroup(p)?.label ?? null,
      plan: { label: planLabel, tone },
    };
  });
}

/** The Trainees this staff member viewed last, newest first, at most five. */
export async function recentlyViewed(
  db: SupabaseClient,
  staffId: string,
  scope: BranchScope,
): Promise<PickerRow[]> {
  const { data, error } = await db
    .from("activity_logs")
    .select("user_id, created_at")
    .eq("actor_id", staffId)
    .eq("action", VIEW_AS_STARTED)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) {
    console.error("[view-as] recent read failed:", error.message);
    return [];
  }
  const ids = Array.from(new Set((data ?? []).map((row: { user_id: string }) => row.user_id))).slice(0, 5);
  if (ids.length === 0) return [];

  const { data: profiles, error: profileError } = await db.from("profiles").select(PICKER_COLUMNS).in("id", ids);
  if (profileError) {
    console.error("[view-as] recent profiles read failed:", profileError.message);
    return [];
  }
  const byId = new Map(((profiles ?? []) as PickerProfile[]).map((p) => [p.id, p]));
  const ordered = ids.map((id) => byId.get(id)).filter((p): p is PickerProfile => p !== undefined);
  return pickerRows(db, ordered, scope, null, 5);
}

export const VIEW_AS_STARTED = "view_as_started";
export const VIEW_AS_ENDED = "view_as_ended";

/** Writes a view's start or end row on the viewed Trainee's activity log. */
export async function logViewAs(
  db: SupabaseClient<Database>,
  action: typeof VIEW_AS_STARTED | typeof VIEW_AS_ENDED,
  entry: { traineeId: string; staffId: string; staffName: string | null; metadata?: Record<string, string> }
): Promise<{ ok: boolean }> {
  const { error } = await db.from("activity_logs").insert({
    user_id: entry.traineeId,
    action,
    actor_id: entry.staffId,
    actor_name: entry.staffName || "צוות",
    ...(entry.metadata ? { metadata: entry.metadata } : {}),
  });
  if (error) console.error(`[view-as] ${action} log failed:`, error.message);
  return { ok: !error };
}
