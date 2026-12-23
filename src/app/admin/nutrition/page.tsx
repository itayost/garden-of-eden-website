import { NutritionTable } from "@/components/admin/nutrition/NutritionTable";
import { loadNutritionRows } from "@/features/nutrition/lib/queries/nutrition-rows";
import { createClient } from "@/lib/supabase/server";

export default async function AdminNutritionPage() {
  const rows = await loadNutritionRows(await createClient());

  return (
    <>
      <h1 className="sr-only">תזונה</h1>
      <NutritionTable rows={rows} />
    </>
  );
}
