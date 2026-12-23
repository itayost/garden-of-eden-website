"use server";

import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";

export async function getUserNextGameForAdmin(
  userId: string,
): Promise<{ game_date: string; opponent: string; updated_at: string } | null> {
  const { error } = await verifyAdminOrTrainer();
  if (error) return null;

  const supabase = await createClient();
  const { data } = await typedFrom(supabase, "trainee_next_games")
    .select("game_date, opponent, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  return (data as { game_date: string; opponent: string; updated_at: string } | null) ?? null;
}
