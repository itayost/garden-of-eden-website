import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { byFullName, readAllPages } from "@/lib/supabase/in-chunks";
import type { Database } from "@/types/database.generated";
import type { NutritionRow } from "../nutrition-gaps";

/**
 * Every trainee with what they have of the two menus and the recommendations,
 * by name. Pages past PostgREST's 1000-row cap; a failed read throws rather
 * than show people as missing what they have.
 */
export async function loadNutritionRows(db: SupabaseClient<Database>): Promise<NutritionRow[]> {
  const [trainees, menus, recommendations] = await Promise.all([
    readAllPages(() =>
      db.from("profiles").select("id, full_name, position").eq("role", "trainee").is("deleted_at", null).order("id"),
    ),
    readAllPages(() =>
      db
        .from("trainee_meal_plans")
        .select("id, user_id, workout_day_pdf_url, rest_day_pdf_url")
        .is("deleted_at", null)
        .order("id"),
    ),
    readAllPages(() =>
      db.from("nutrition_recommendations").select("id, user_id").is("deleted_at", null).order("id"),
    ),
  ]);
  const failed = [trainees, menus, recommendations].find((read) => read.error !== null);
  if (failed) throw new Error(`Nutrition list read failed: ${failed.error?.message}`);

  const menuOf = new Map(menus.data.map((menu) => [menu.user_id, menu]));
  const advised = new Set(recommendations.data.map((row) => row.user_id));
  return trainees.data
    .map((trainee) => ({
      ...trainee,
      workoutMenu: Boolean(menuOf.get(trainee.id)?.workout_day_pdf_url),
      restMenu: Boolean(menuOf.get(trainee.id)?.rest_day_pdf_url),
      recommendations: advised.has(trainee.id),
    }))
    .sort(byFullName);
}
