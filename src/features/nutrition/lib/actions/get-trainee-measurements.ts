"use server";

import { verifyUserAccess } from "@/lib/actions/shared/verify-user-access";
import { isValidUUID } from "@/lib/validations/common";
import type { Profile } from "@/types/database";
import type { NutritionMeasurementRow } from "../../types";
import { getCurrentUser } from "@/lib/supabase/current-user";
import { readMeasurements } from "../queries/read";

/**
 * Get the measurement history for a trainee.
 *
 * Access:
 * - Trainees can read their own history (`body_fat_percentage` masked to null).
 * - Admins and trainers can read any trainee's history with all fields.
 *
 * Returns an empty array on unauthorized access — never throws.
 */
export async function getTraineeMeasurements(
  userId: string
): Promise<NutritionMeasurementRow[]> {
  if (!isValidUUID(userId)) return [];

  const { authorized, supabase } = await verifyUserAccess(userId);
  if (!authorized) return [];

  const user = await getCurrentUser();

  if (!user) return [];

  // Look up the caller's role to decide whether to mask body_fat_percentage.
  const { data: callerProfile } = (await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .is("deleted_at", null)
    .single()) as { data: Pick<Profile, "role"> | null };

  const callerRole = callerProfile?.role ?? "trainee";
  return readMeasurements(supabase, userId, { maskBodyFat: callerRole === "trainee" });
}
