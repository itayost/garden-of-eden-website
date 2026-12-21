"use server";

/**
 * The bot's switches on the chat screen, Admins only: the global one
 * (branchId null) and one per branch. A missing row is on, so the first
 * change of a switch (turning it off) creates its row.
 */
import { verifyAdmin } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidUUID } from "@/lib/validations/common";
import { INBOX_MESSAGES, revalidateInbox, type ActionResult } from "../staff-conversation";
import { botSettingsTable } from "../tables";

export async function setBotSwitchAction(branchId: string | null, enabled: boolean): Promise<ActionResult> {
  const { error: authError, user } = await verifyAdmin();
  if (authError) return { error: authError };
  if (branchId !== null && !isValidUUID(branchId)) return { error: INBOX_MESSAGES.failed };
  if (typeof enabled !== "boolean") return { error: INBOX_MESSAGES.failed };

  const { error } = await botSettingsTable(createAdminClient()).upsert(
    { branch_id: branchId, enabled, updated_by: user!.id, updated_at: new Date().toISOString() },
    { onConflict: "branch_id" },
  );
  if (error) {
    console.error("[whatsapp inbox] bot switch failed:", error.message);
    return { error: INBOX_MESSAGES.failed };
  }
  revalidateInbox();
  return { success: true };
}
