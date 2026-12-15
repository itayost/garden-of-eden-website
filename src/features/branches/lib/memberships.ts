import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { typedFrom } from "@/lib/supabase/helpers";
import { readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy } from "@/lib/utils/collections";
import { isValidUUID, normalizePhoneIL } from "@/lib/validations/common";
import { isInBranchScope, type BranchScope } from "@/lib/branches/branch-scope";
import type { Branch, BranchOption } from "@/types/branches";
import { toBranchOption } from "@/types/branches";

/**
 * Membership reads and writes that need the service role.
 *
 * profile_branches lets a user read only their own rows, so any staff surface
 * that needs another user's branches comes through here with an admin client.
 * Every caller must already be gated by verifyAdmin / verifyAdminOrTrainer;
 * this module trusts the client it is handed and checks nothing itself.
 */

export const OUT_OF_SCOPE_TRAINEE_ERROR = "המתאמן אינו בסניף שלך";

interface MembershipRow {
  profile_id: string;
  branch_id: string;
}

/**
 * Each profile's branch ids, or the read error. For a caller that must not
 * treat a failed read as "no branches" (an access check).
 */
export async function readBranchIdsByProfile(
  db: SupabaseClient,
  profileIds: readonly string[],
): Promise<{ data: Map<string, string[]>; error: { message: string } | null }> {
  // The users list asks for every user at once: a slice of ids per request.
  const { data, error } = await readInChunks<MembershipRow>(profileIds, "profile_id", () =>
    typedFrom(db, "profile_branches")
      .select("profile_id, branch_id")
      .order("profile_id")
      .order("branch_id"),
  );
  if (error) return { data: new Map(), error };
  const grouped = groupBy(data, (row) => row.profile_id);
  return { data: new Map([...grouped].map(([id, rows]) => [id, rows.map((row) => row.branch_id)])), error: null };
}

/** Each profile's branch ids; a failed read is logged and answers none. */
export async function loadBranchIdsByProfile(
  db: SupabaseClient,
  profileIds: readonly string[],
): Promise<Map<string, string[]>> {
  const { data, error } = await readBranchIdsByProfile(db, profileIds);
  if (error) console.error("loadBranchIdsByProfile error:", error);
  return data;
}

/**
 * Profile ids that belong to at least one of the given branches, page by
 * page: a scope is every member, and PostgREST stops at 1000 rows.
 */
export async function listProfileIdsInBranches(
  db: SupabaseClient,
  branchIds: readonly string[],
): Promise<string[]> {
  if (branchIds.length === 0) return [];

  const { data, error } = await readInChunks<{ profile_id: string }>(branchIds, "branch_id", () =>
    typedFrom(db, "profile_branches")
      .select("profile_id")
      .order("profile_id")
      .order("branch_id"),
  );

  if (error) {
    console.error("listProfileIdsInBranches error:", error);
    return [];
  }

  return Array.from(new Set(data.map((row) => row.profile_id)));
}

/**
 * The profile ids a scope may see, or null for no restriction.
 * An empty array is a real answer: the scope's branches have no members.
 */
export async function scopedProfileIds(
  db: SupabaseClient,
  scope: BranchScope,
): Promise<string[] | null> {
  if (scope.kind === "all") return null;
  return listProfileIdsInBranches(db, scope.ids);
}

/**
 * The profile ids a list may show: the caller's scope, intersected with an
 * optional admin-picked branch. Null means no restriction at all.
 */
export async function visibleProfileIds(
  db: SupabaseClient,
  scope: BranchScope,
  filterBranchId: string | undefined,
): Promise<string[] | null> {
  const scoped = await scopedProfileIds(db, scope);
  // A hand-typed ?branch= that is not a uuid is ignored, not sent to Postgres.
  if (!filterBranchId || !isValidUUID(filterBranchId)) return scoped;

  const members = await listProfileIdsInBranches(db, [filterBranchId]);
  if (scoped === null) return members;
  return scoped.filter((id) => members.includes(id));
}

/**
 * Normalized own phones of the trainees among these profiles. A failed read
 * returns no phones, so a scope built from it shows less, never more.
 */
export async function traineePhones(
  db: SupabaseClient,
  ids: readonly string[],
): Promise<Set<string>> {
  const { data, error } = await readInChunks<{ phone: string | null }>(ids, "id", () =>
    typedFrom(db, "profiles").select("phone").eq("role", "trainee").not("phone", "is", null),
  );

  if (error) {
    console.error("traineePhones error:", error);
    return new Set();
  }

  return new Set(
    data
      .map((row) => normalizePhoneIL(row.phone))
      .filter((phone): phone is string => phone !== null),
  );
}

/** True when the caller's scope covers this trainee. */
export async function isTraineeInScope(
  db: SupabaseClient,
  scope: BranchScope,
  traineeId: string,
): Promise<boolean> {
  if (scope.kind === "all") return true;
  const memberships = await loadBranchIdsByProfile(db, [traineeId]);
  return isInBranchScope(scope, memberships.get(traineeId) ?? []);
}

/** The branches this user manages (a Branch manager). */
export async function loadManagedBranchIds(db: SupabaseClient, profileId: string): Promise<string[]> {
  const { data } = (await typedFrom(db, "profile_branches")
    .select("branch_id")
    .eq("profile_id", profileId)
    .eq("manages", true)) as { data: { branch_id: string }[] | null };
  return (data ?? []).map((row) => row.branch_id);
}

/**
 * Replaces a user's memberships wholesale. Delete then insert: the form always
 * submits the complete list. stampAdmin marks the profile as hand-edited so
 * the Arbox sync leaves it alone. A membership's one piece of state, whether
 * the user manages that branch, is set from managedBranchIds when given (only
 * an Admin sets it) and otherwise kept as it was for every branch that stays.
 */
export async function replaceProfileBranches(
  db: SupabaseClient,
  profileId: string,
  branchIds: readonly string[],
  options: { stampAdmin: boolean; managedBranchIds?: readonly string[] },
): Promise<{ error: string | null }> {
  let managed: ReadonlySet<string>;
  if (options.managedBranchIds) {
    managed = new Set(options.managedBranchIds);
  } else {
    const { data: current, error: readError } = (await typedFrom(db, "profile_branches")
      .select("branch_id")
      .eq("profile_id", profileId)
      .eq("manages", true)) as { data: { branch_id: string }[] | null; error: { message: string } | null };
    if (readError) {
      console.error("replaceProfileBranches read error:", readError);
      return { error: "שגיאה בעדכון הסניפים" };
    }
    managed = new Set((current ?? []).map((row) => row.branch_id));
  }

  const { error: deleteError } = await typedFrom(db, "profile_branches")
    .delete()
    .eq("profile_id", profileId);

  if (deleteError) {
    console.error("replaceProfileBranches delete error:", deleteError);
    return { error: "שגיאה בעדכון הסניפים" };
  }

  if (branchIds.length > 0) {
    const { error: insertError } = await typedFrom(db, "profile_branches").insert(
      branchIds.map((branchId) => ({
        profile_id: profileId,
        branch_id: branchId,
        manages: managed.has(branchId),
      })),
    );
    if (insertError) {
      console.error("replaceProfileBranches insert error:", insertError);
      return { error: "שגיאה בעדכון הסניפים" };
    }
  }

  if (options.stampAdmin) {
    const { error: stampError } = await db
      .from("profiles")
      .update({ branches_set_by_admin_at: new Date().toISOString() })
      .eq("id", profileId);
    if (stampError) {
      console.error("replaceProfileBranches stamp error:", stampError);
      return { error: "שגיאה בעדכון הסניפים" };
    }
  }

  return { error: null };
}

/** Active branches in display order, as picker options. */
export async function loadBranchOptions(db: SupabaseClient): Promise<BranchOption[]> {
  const { data, error } = (await typedFrom(db, "branches")
    .select("*")
    .eq("is_active", true)
    .order("order_index")) as { data: Branch[] | null; error: { message: string } | null };

  if (error) {
    console.error("loadBranchOptions error:", error);
    return [];
  }
  return (data ?? []).map(toBranchOption);
}

/** Every branch, active or not, in display order. */
export async function loadAllBranches(db: SupabaseClient): Promise<Branch[]> {
  const { data, error } = (await typedFrom(db, "branches")
    .select("*")
    .order("order_index")) as { data: Branch[] | null; error: { message: string } | null };

  if (error) {
    console.error("loadAllBranches error:", error);
    return [];
  }
  return data ?? [];
}

/** Active branches one user belongs to, in display order. */
export async function loadMemberBranchOptions(
  db: SupabaseClient,
  profileId: string,
): Promise<BranchOption[]> {
  const [options, memberships] = await Promise.all([
    loadBranchOptions(db),
    loadBranchIdsByProfile(db, [profileId]),
  ]);
  const ids = memberships.get(profileId) ?? [];
  return options.filter((option) => ids.includes(option.id));
}

/** Resolves ids to Hebrew names in the order given; unknown ids are dropped. */
export function branchNamesFor(
  branchIds: readonly string[],
  branches: readonly BranchOption[],
): string[] {
  const byId = new Map(branches.map((b) => [b.id, b.nameHe]));
  return branchIds.flatMap((id) => {
    const name = byId.get(id);
    return name ? [name] : [];
  });
}
