"use server";

import { revalidatePath } from "next/cache";
import {
  branchNamesFor,
  loadBranchIdsByProfile,
  loadBranchOptions,
  loadManagedBranchIds,
  replaceProfileBranches,
} from "@/features/branches/lib/memberships";
import { syncSignInBan } from "@/lib/auth/sign-in-ban";
import { verifyAdmin } from "@/lib/actions/shared";
import { branchFieldChange } from "@/lib/branches/branch-change";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/supabase/current-user";
import { isValidUUID } from "@/lib/validations/common";
import {
  getAccountChanges,
  getActionType,
  userAccountSchema,
  type UserAccountData,
} from "@/lib/validations/user-edit";

type ActionResult = { success: true } | { error: string };

/** Sets a user's role and whether their account is active. Admins only, never on themselves. */
export async function updateUserAccountAction(userId: string, input: UserAccountData): Promise<ActionResult> {
  const { error: authError, user } = await verifyAdmin();
  if (authError) return { error: authError };
  if (!isValidUUID(userId)) return { error: "מזהה משתמש לא תקין" };
  const parsed = userAccountSchema.safeParse(input);
  if (!parsed.success) return { error: "קלט לא תקין" };
  const next = parsed.data;

  const db = createAdminClient();
  try {
    const { data: target, error: readError } = await db.from("profiles").select("*").eq("id", userId).single();
    if (readError || !target) return { error: "משתמש לא נמצא" };

    const changes = getAccountChanges(target, next);
    if (changes.length === 0) return { success: true };
    if (userId === user!.id) return { error: "לא ניתן לשנות את התפקיד או הסטטוס של עצמך" };

    const roleChanged = target.role !== next.role;
    const branchIds = roleChanged ? ((await loadBranchIdsByProfile(db, [userId])).get(userId) ?? []) : [];
    // A trainee or trainer with no branch is invisible to the staff of every branch.
    if (roleChanged && next.role !== "admin" && branchIds.length === 0) {
      return { error: "קודם צריך לבחור סניף בפרטים האישיים" };
    }
    // Only a trainer manages a branch, so the flags go with the role.
    const managedIds = roleChanged && next.role !== "trainer" ? await loadManagedBranchIds(db, userId) : [];

    const nextState = { ...next, deleted_at: target.deleted_at };
    if (!(await syncSignInBan(db, userId, target, nextState))) return { error: "שגיאה בעדכון החשבון" };

    const { error: updateError } = await db
      .from("profiles")
      .update({ ...next, updated_at: new Date().toISOString() })
      .eq("id", userId);
    if (updateError) {
      console.error("Account update error:", updateError);
      await syncSignInBan(db, userId, nextState, target);
      return { error: "שגיאה בעדכון החשבון" };
    }

    if (managedIds.length > 0) {
      const { error: branchError } = await replaceProfileBranches(db, userId, branchIds, {
        stampAdmin: true,
        managedBranchIds: [],
      });
      if (branchError) return { error: branchError };
    }
    const managedChange =
      managedIds.length > 0
        ? branchFieldChange(branchNamesFor(managedIds, await loadBranchOptions(db)), [])
        : null;

    await db.from("activity_logs").insert({
      user_id: userId,
      action: getActionType(changes),
      actor_id: user!.id,
      actor_name: (await getCurrentProfile())?.full_name || "מנהל",
      changes: JSON.parse(
        JSON.stringify([...changes, ...(managedChange ? [{ ...managedChange, field: "managed_branches" }] : [])]),
      ),
    });

    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);
    return { success: true };
  } catch (error) {
    console.error("Account update error:", error);
    return { error: "שגיאה בעדכון החשבון" };
  }
}
