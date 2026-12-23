"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { userEditSchema, type UserEditFormData, getFieldChanges, getActionType } from "@/lib/validations/user-edit";
import { signInBanChange } from "@/lib/auth/sign-in-ban";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { isValidUUID, formatPhoneToInternational } from "@/lib/validations/common";
import {
  branchNamesFor,
  loadBranchIdsByProfile,
  loadBranchOptions,
  replaceProfileBranches,
  loadManagedBranchIds,
} from "@/features/branches/lib/memberships";
import { branchFieldChange } from "@/lib/branches/branch-change";
import type { BranchScope } from "@/lib/branches/branch-scope";
import { getBranchScopeAction } from "@/lib/actions/shared";
import { isTraineeInScope, OUT_OF_SCOPE_TRAINEE_ERROR } from "@/features/branches/lib/memberships";

type ActionResult =
  | { success: true; userId?: string; message?: string }
  | { error: string; fieldErrors?: Record<string, string[]> };

/**
 * Update an existing user's profile and auth record
 *
 * - Updates auth.users phone via Admin API (creates phone identity)
 * - Updates profile fields
 * - Logs activity
 * - Trainers can only edit trainees
 */
export async function updateUserAction(
  userId: string,
  input: UserEditFormData
): Promise<ActionResult> {
  // 1. Verify admin or trainer
  const { error: authError, user, profile: callerProfile } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  // 2. Validate userId
  if (!isValidUUID(userId)) {
    return { error: "מזהה משתמש לא תקין" };
  }

  // 3. Validate input
  const validated = userEditSchema.safeParse(input);
  if (!validated.success) {
    return {
      error: "אימות נתונים נכשל",
      fieldErrors: validated.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const { full_name, phone, birthdate, club, gender, guardian_phone, role, is_active, branch_ids, managed_branch_ids } = validated.data;
  const adminClient = createAdminClient();

  try {
    // 4. Fetch target user profile for permission checks and change detection
    const { data: targetProfile, error: fetchError } = await adminClient
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (fetchError || !targetProfile) {
      return { error: "משתמש לא נמצא" };
    }

    if (targetProfile.phone && !phone) {
      return { error: "לא ניתן להסיר מספר טלפון המשמש להתחברות" };
    }

    let trainerScope: BranchScope | null = null;
    // 5. Trainers can only edit trainees, and cannot change role/is_active
    if (callerProfile?.role === "trainer") {
      if (targetProfile.role !== "trainee") {
        return { error: "מאמנים יכולים לערוך רק מתאמנים" };
      }
      if (role !== targetProfile.role || is_active !== targetProfile.is_active) {
        return { error: "מאמנים לא יכולים לשנות תפקיד או סטטוס" };
      }
      const scopeResult = await getBranchScopeAction();
      if ("error" in scopeResult) return { error: scopeResult.error };
      if (!(await isTraineeInScope(adminClient, scopeResult.data.scope, userId))) {
        return { error: OUT_OF_SCOPE_TRAINEE_ERROR };
      }
      trainerScope = scopeResult.data.scope;
    }

    // 6. Prevent self-modification of role or is_active
    if (userId === user!.id) {
      if (role !== targetProfile.role || is_active !== targetProfile.is_active) {
        return { error: "לא ניתן לשנות את התפקיד או הסטטוס של עצמך" };
      }
    }

    // 7. Detect changes, including branch memberships
    const [membershipMap, branchOptions] = await Promise.all([
      loadBranchIdsByProfile(adminClient, [userId]),
      loadBranchOptions(adminClient),
    ]);
    const originalBranchIds = membershipMap.get(userId) ?? [];
    // A trainer may only toggle their own branches: memberships outside the
    // trainer's scope are carried over untouched, whatever the form sent.
    const nextBranchIds =
      trainerScope && trainerScope.kind === "branches"
        ? [
            ...originalBranchIds.filter((id) => !trainerScope.ids.includes(id)),
            ...branch_ids.filter((id) => trainerScope.ids.includes(id)),
          ]
        : branch_ids;
    const branchChange = branchFieldChange(
      branchNamesFor(originalBranchIds, branchOptions),
      branchNamesFor(nextBranchIds, branchOptions),
    );

    // Which branches a trainer manages is an Admin's call (ADR-0009). For
    // anyone else the stored flags are kept as they are.
    const callerIsAdmin = callerProfile!.role === "admin";
    const nextManagedIds = callerIsAdmin
      ? role === "trainer"
        ? managed_branch_ids.filter((id) => nextBranchIds.includes(id))
        : []
      : undefined;
    const managedChange = nextManagedIds
      ? branchFieldChange(
          branchNamesFor(await loadManagedBranchIds(adminClient, userId), branchOptions),
          branchNamesFor(nextManagedIds, branchOptions),
        )
      : null;

    const changes = [
      ...getFieldChanges(targetProfile, validated.data),
      ...(branchChange ? [branchChange] : []),
      ...(managedChange ? [{ ...managedChange, field: "managed_branches" }] : []),
    ];
    if (changes.length === 0) {
      return { success: true, message: "לא בוצעו שינויים" };
    }

    // 8. If the phone changed, or the role and account state block or unblock
    // the sign-in, update auth.users via Admin API
    const nextAccount = { role, is_active, deleted_at: targetProfile.deleted_at };
    const formattedPhone = phone ? formatPhoneToInternational(phone) : null;
    const phoneChanged = changes.some((c) => c.field === "phone");

    const authChange = {
      ...(phoneChanged && formattedPhone ? { phone: formattedPhone, phone_confirm: true } : {}),
      ...signInBanChange(targetProfile, nextAccount),
    };

    if (Object.keys(authChange).length > 0) {
      const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(userId, authChange);

      if (authUpdateError) {
        if (authUpdateError.message?.includes("already registered") ||
            authUpdateError.message?.includes("already been registered")) {
          return { error: "מספר הטלפון כבר רשום במערכת" };
        }
        console.error("Auth update error:", authUpdateError);
        return { error: "שגיאה בעדכון פרטי ההזדהות" };
      }
    }

    // 9. Update profile
    const { error: profileError } = await adminClient
      .from("profiles")
      .update({
        full_name,
        phone: formattedPhone,
        birthdate: birthdate || null,
        club: club || null,
        ...(gender !== undefined ? { gender: gender || null } : {}),
        ...(guardian_phone !== undefined ? { guardian_phone: guardian_phone || null } : {}),
        role,
        is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (profileError) {
      console.error("Profile update error:", profileError);
      const authRollback = {
        ...(phoneChanged && targetProfile.phone
          ? { phone: formatPhoneToInternational(targetProfile.phone), phone_confirm: true }
          : {}),
        ...signInBanChange(nextAccount, targetProfile),
      };
      if (Object.keys(authRollback).length > 0) {
        const { error: rollbackError } = await adminClient.auth.admin.updateUserById(userId, authRollback);
        if (rollbackError) {
          console.error("Auth rollback error:", rollbackError);
        }
      }
      return { error: "שגיאה בעדכון הפרופיל" };
    }

    // 9b. Branch memberships. Trainers may set these on trainees (the
    // trainer-edits-trainee rule in step 5 already holds here).
    if (branchChange || managedChange) {
      const { error: branchError } = await replaceProfileBranches(
        adminClient,
        userId,
        nextBranchIds,
        { stampAdmin: true, managedBranchIds: nextManagedIds },
      );
      if (branchError) return { error: branchError };
    }

    // 10. Log activity
    const actionType = getActionType(changes);
    await adminClient.from("activity_logs").insert({
      user_id: userId,
      action: actionType,
      actor_id: user!.id,
      actor_name: callerProfile?.full_name || (callerProfile?.role === "admin" ? "מנהל" : "מאמן"),
      changes: JSON.parse(JSON.stringify(changes)),
    });

    // 11. Revalidate
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);

    return { success: true };
  } catch (error) {
    console.error("Update user error:", error);
    return {
      error: "שגיאה בעדכון המשתמש",
    };
  }
}
