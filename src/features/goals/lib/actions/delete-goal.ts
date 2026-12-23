"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { Profile } from "@/types/database";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { isValidUUID } from "@/lib/validations/common";
import { isAccountBlocked } from "@/lib/auth/account-block";
import { getCurrentUser } from "@/lib/supabase/current-user";

interface DeleteGoalResult {
  success: boolean;
  error?: string;
}

/**
 * Delete a goal
 * Only trainers and admins can delete goals
 */
export async function deleteGoal(goalId: string): Promise<DeleteGoalResult> {
  if (!isValidUUID(goalId)) {
    return { success: false, error: "מזהה יעד לא תקין" };
  }

  const supabase = await createClient();

  // Verify caller is trainer or admin
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Unauthorized" };
  }

  const { data: profile } = (await supabase
    .from("profiles")
    .select("role, is_active, deleted_at")
    .eq("id", user.id)
    .single()) as { data: Pick<Profile, "role" | "is_active" | "deleted_at"> | null };

  if (!profile?.role || isAccountBlocked(profile) || !["trainer", "admin"].includes(profile.role)) {
    return { success: false, error: "רק מאמנים יכולים למחוק יעדים" };
  }

  // Verify the goal exists before attempting to delete
  const { data: goalToDelete } = (await supabase
    .from("player_goals")
    .select("id, user_id")
    .eq("id", goalId)
    .single()) as { data: { id: string; user_id: string } | null };

  if (!goalToDelete) {
    return { success: false, error: "היעד לא נמצא" };
  }

  const scopeError = await assertTraineeInScope(goalToDelete.user_id);
  if (scopeError) return { success: false, error: scopeError };

  const { error } = await supabase
    .from("player_goals")
    .delete()
    .eq("id", goalId);

  if (error) {
    console.error("Error deleting goal:", error);
    return { success: false, error: "שגיאה במחיקת היעד" };
  }

  // Revalidate pages
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/assessments");
  revalidatePath("/admin/assessments", "layout");

  return { success: true };
}
