import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { typedFrom } from "@/lib/supabase/helpers";
import type {
  NutritionData,
  NutritionMeasurementRow,
  NutritionRecommendationRow,
  TraineeMealPlanRow,
} from "../../types";
import { aggregateSleepDataByMonth } from "../utils/sleep-analytics";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = SupabaseClient<any>;

/**
 * A Trainee's meal plan, recommendation and sleep data, read through `db`
 * (the caller's client, or the service role in a view as player). Every query
 * names `userId`, so it never leans on RLS to pick the rows. The caller checks
 * access first.
 */
export async function readNutritionData(db: Db, userId: string): Promise<NutritionData> {
  const [{ data: mealPlan }, { data: recommendation }, { data: sleepForms }] = await Promise.all([
    db
      .from("trainee_meal_plans")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle() as unknown as Promise<{ data: TraineeMealPlanRow | null }>,
    db
      .from("nutrition_recommendations")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle() as unknown as Promise<{ data: NutritionRecommendationRow | null }>,
    db
      .from("pre_workout_forms")
      .select("submitted_at, sleep_hours")
      .eq("user_id", userId)
      .order("submitted_at", { ascending: true }) as unknown as Promise<{
      data: { submitted_at: string; sleep_hours: string | null }[] | null;
    }>,
  ]);

  return {
    mealPlan,
    recommendation,
    sleepData: sleepForms ? aggregateSleepDataByMonth(sleepForms) : [],
  };
}

/**
 * A Trainee's live measurements, newest first. `maskBodyFat` hides the body
 * fat percentage, as every trainee-facing screen must.
 */
export async function readMeasurements(
  db: Db,
  userId: string,
  { maskBodyFat }: { maskBodyFat: boolean }
): Promise<NutritionMeasurementRow[]> {
  const { data } = (await typedFrom(db, "nutrition_measurements")
    .select("*")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("measurement_date", { ascending: false })
    .order("created_at", { ascending: false })) as { data: NutritionMeasurementRow[] | null };

  if (!data) return [];
  return maskBodyFat ? data.map((row) => ({ ...row, body_fat_percentage: null })) : data;
}
