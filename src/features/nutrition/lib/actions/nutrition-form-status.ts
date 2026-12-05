"use server";

import { getSubject } from "@/features/view-as/lib/subject";

/**
 * Whether the trainee whose area this is has already sent the nutrition form.
 * Read on the server through getSubject(), so a staff member viewing as a
 * player sees the player's answer, not their own.
 */
export async function hasSentNutritionFormAction(): Promise<boolean> {
  const subject = await getSubject();
  if (!subject) return false;
  const { data, error } = await subject.db
    .from("nutrition_forms")
    .select("id")
    .eq("user_id", subject.userId)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("hasSentNutritionFormAction failed:", error.message);
    return false;
  }
  return data !== null;
}
