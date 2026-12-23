"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { userEditSchemaFor, type UserEditFormData, getFieldChanges } from "@/lib/validations/user-edit";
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
 * Update an existing user's personal details and auth record. Role and account
 * status are updateUserAccountAction's.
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

  const adminClient = createAdminClient();

  try {
    // 3. Fetch target user profile for permission checks and change detection
    const { data: targetProfile, error: fetchError } = await adminClient
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (fetchError || !targetProfile) {
      return { error: "משתמש לא נמצא" };
    }

    // 4. Validate input, by the role the user has
    const role = targetProfile.role ?? "trainee"; // the column default; the column has no NOT NULL yet
    const validated = userEditSchemaFor(role).safeParse(input);
    if (!validated.success) {
      return {
        error: "אימות נתונים נכשל",
        fieldErrors: validated.error.flatten().fieldErrors as Record<string, string[]>,
      };
    }
    const { full_name, phone, birthdate, club, gender, position, guardian_phone, guardian_name, branch_ids, managed_branch_ids } =
      validated.data;

    if (targetProfile.phone && !phone) {
      const message = "לא ניתן להסיר מספר טלפון המשמש להתחברות";
      return { error: message, fieldErrors: { phone: [message] } };
    }

    let trainerScope: BranchScope | null = null;
    // 5. Trainers can only edit trainees
    if (callerProfile?.role === "trainer") {
      if (targetProfile.role !== "trainee") {
        return { error: "מאמנים יכולים לערוך רק מתאמנים" };
      }
      const scopeResult = await getBranchScopeAction();
      if ("error" in scopeResult) return { error: scopeResult.error };
      if (!(await isTraineeInScope(adminClient, scopeResult.data.scope, userId))) {
        return { error: OUT_OF_SCOPE_TRAINEE_ERROR };
      }
      trainerScope = scopeResult.data.scope;
    }

    // 6. Detect changes, including branch memberships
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

    // 7. If phone changed, update auth.users via Admin API
    const formattedPhone = phone ? formatPhoneToInternational(phone) : null;
    const phoneChanged = changes.some((c) => c.field === "phone");

    if (phoneChanged && formattedPhone) {
      const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(userId, {
        phone: formattedPhone,
        phone_confirm: true,
      });

      if (authUpdateError) {
        if (authUpdateError.message?.includes("already registered") ||
            authUpdateError.message?.includes("already been registered")) {
          const message = "המספר הזה כבר רשום אצל משתמש אחר";
          return { error: message, fieldErrors: { phone: [message] } };
        }
        console.error("Auth update error:", authUpdateError);
        return { error: "שגיאה בעדכון פרטי ההזדהות" };
      }
    }

    // 8. Update profile
    const { error: profileError } = await adminClient
      .from("profiles")
      .update({
        full_name,
        phone: formattedPhone,
        birthdate: birthdate || null,
        club: club || null,
        ...(gender !== undefined ? { gender: gender || null } : {}),
        ...(position !== undefined ? { position: position || null } : {}),
        ...(guardian_phone !== undefined ? { guardian_phone: guardian_phone || null } : {}),
        ...(guardian_name !== undefined ? { guardian_name: guardian_name || null } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (profileError) {
      console.error("Profile update error:", profileError);
      if (phoneChanged && targetProfile.phone) {
        const { error: rollbackError } =
          await adminClient.auth.admin.updateUserById(userId, {
            phone: formatPhoneToInternational(targetProfile.phone),
            phone_confirm: true,
          });
        if (rollbackError) {
          console.error("Auth phone rollback error:", rollbackError);
        }
      }
      return { error: "שגיאה בעדכון הפרופיל" };
    }

    // 8b. Branch memberships. Trainers may set these on trainees (the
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

    // 9. Log activity
    await adminClient.from("activity_logs").insert({
      user_id: userId,
      action: "user_updated",
      actor_id: user!.id,
      actor_name: callerProfile?.full_name || (callerProfile?.role === "admin" ? "מנהל" : "מאמן"),
      changes: JSON.parse(JSON.stringify(changes)),
    });

    // 10. Revalidate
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
