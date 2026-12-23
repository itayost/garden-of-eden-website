"use server";

import { revalidatePath } from "next/cache";
import { OUT_OF_SCOPE_TRAINEE_ERROR } from "@/features/branches/lib/memberships";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { isValidUUID } from "@/lib/validations/common";

type ActionResult = { success: true } | { error: string };

/**
 * Update a trainee's avatar URLs in their profile
 *
 * Updates both avatar_url (for app-wide avatars) and
 * processed_avatar_url (the cut-out, for the weekly report and the player summary)
 *
 * @param traineeUserId - The trainee's user ID
 * @param originalUrl - URL for the original image (used for avatars)
 * @param processedUrl - URL for the processed image (the cut-out, no background)
 */
export async function updateTraineeAvatarUrls(
  traineeUserId: string,
  originalUrl: string,
  processedUrl: string
): Promise<ActionResult> {
  // 1. Verify admin/trainer role
  const { error: authError, user, profile } = await verifyAdminOrTrainer();
  if (authError || !user) {
    return { error: "אין הרשאה" };
  }
  const actorId = user.id;

  // 2. Validate traineeUserId format
  if (!isValidUUID(traineeUserId)) {
    return { error: "מזהה משתמש לא תקין" };
  }

  // 3. Validate URLs are provided
  if (!originalUrl || !processedUrl) {
    return { error: "חסרה תמונה" };
  }

  const scopeError = await assertTraineeInScope(traineeUserId);
  if (scopeError) return { error: scopeError };

  const adminClient = createAdminClient();

  try {
    // 4. Check if trainee exists
    const { data: traineeProfile, error: fetchError } = await adminClient
      .from("profiles")
      .select("id, role")
      .eq("id", traineeUserId)
      .single();

    if (fetchError || !traineeProfile) {
      return { error: "משתמש לא נמצא" };
    }
    // The scope check goes by branch, which a colleague shares too.
    if (profile?.role !== "admin" && traineeProfile.role !== "trainee") {
      return { error: OUT_OF_SCOPE_TRAINEE_ERROR };
    }

    // 5. Update profile with both avatar URLs
    const { error: updateError } = await adminClient
      .from("profiles")
      .update({
        avatar_url: originalUrl,
        processed_avatar_url: processedUrl,
      })
      .eq("id", traineeUserId);

    if (updateError) {
      console.error("Update avatar URLs error:", updateError);
      return { error: "שגיאה בעדכון התמונה" };
    }

    // 6. Log activity
    await adminClient.from("activity_logs").insert({
      user_id: traineeUserId,
      action: "avatar_updated",
      actor_id: actorId,
      metadata: {
        original_url: originalUrl,
        processed_url: processedUrl,
      },
    });

    // 7. Revalidate relevant paths
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${traineeUserId}`);
    revalidatePath("/dashboard");

    return { success: true };

  } catch (error) {
    console.error("Update avatar URLs error:", error);
    return {
      error: "שגיאה בעדכון התמונה",
    };
  }
}

/**
 * Clear a trainee's avatar URLs (revert to initials default)
 *
 * Sets both avatar_url and processed_avatar_url to null
 *
 * @param traineeUserId - The trainee's user ID
 */
export async function clearTraineeAvatarUrls(
  traineeUserId: string
): Promise<ActionResult> {
  // 1. Verify admin/trainer role
  const { error: authError, user, profile } = await verifyAdminOrTrainer();
  if (authError || !user) {
    return { error: "אין הרשאה" };
  }
  const actorId = user.id;

  // 2. Validate traineeUserId format
  if (!isValidUUID(traineeUserId)) {
    return { error: "מזהה משתמש לא תקין" };
  }

  const scopeError = await assertTraineeInScope(traineeUserId);
  if (scopeError) return { error: scopeError };

  const adminClient = createAdminClient();

  try {
    // 3. Check if trainee exists
    const { data: traineeProfile, error: fetchError } = await adminClient
      .from("profiles")
      .select("id, role")
      .eq("id", traineeUserId)
      .single();

    if (fetchError || !traineeProfile) {
      return { error: "משתמש לא נמצא" };
    }
    // The scope check goes by branch, which a colleague shares too.
    if (profile?.role !== "admin" && traineeProfile.role !== "trainee") {
      return { error: OUT_OF_SCOPE_TRAINEE_ERROR };
    }

    // 4. Clear both avatar URLs
    const { error: updateError } = await adminClient
      .from("profiles")
      .update({
        avatar_url: null,
        processed_avatar_url: null,
      })
      .eq("id", traineeUserId);

    if (updateError) {
      console.error("Clear avatar URLs error:", updateError);
      return { error: "שגיאה בעדכון התמונה" };
    }

    // 5. Log activity
    await adminClient.from("activity_logs").insert({
      user_id: traineeUserId,
      action: "avatar_cleared",
      actor_id: actorId,
    });

    // 6. Revalidate relevant paths
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${traineeUserId}`);
    revalidatePath("/dashboard");

    return { success: true };

  } catch (error) {
    console.error("Clear avatar URLs error:", error);
    return {
      error: "שגיאה בעדכון התמונה",
    };
  }
}
