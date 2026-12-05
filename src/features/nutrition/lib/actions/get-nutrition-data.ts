"use server";

import { verifyUserAccess } from "@/lib/actions/shared/verify-user-access";
import { isValidUUID } from "@/lib/validations/common";
import type { NutritionData } from "../../types";
import { readNutritionData } from "../queries/read";

const EMPTY_NUTRITION_DATA: NutritionData = {
  mealPlan: null,
  recommendation: null,
  sleepData: [],
};

/**
 * Get all nutrition data for a user (meal plan, recommendations, sleep analytics).
 * Caller must be the user themselves or an admin/trainer.
 */
export async function getNutritionData(userId: string): Promise<NutritionData> {
  if (!isValidUUID(userId)) return EMPTY_NUTRITION_DATA;

  const { authorized, supabase } = await verifyUserAccess(userId);
  if (!authorized) {
    return EMPTY_NUTRITION_DATA;
  }

  return readNutritionData(supabase, userId);
}
