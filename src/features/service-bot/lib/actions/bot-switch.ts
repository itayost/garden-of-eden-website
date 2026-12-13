"use server";

/**
 * The bot's switches, Admins only: the global one (no branch) and one per
 * branch. A missing row is off, so turning one on the first time inserts it.
 */
import { verifyAdmin } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidUUID } from "@/lib/validations/common";
import { INBOX_MESSAGES, revalidateInbox, type ActionResult } from "../staff-conversation";
import { botSettingsTable } from "../tables";

export async function setBotSwitchAction(branchId: string | null, enabled: boolean): Promise<ActionResult> {
  const { error, user } = await verifyAdmin();
  if (error) return { error };
  if (branchId !== null && !isValidUUID(branchId)) return { error: INBOX_MESSAGES.failed };
  if (typeof enabled !== "boolean") return { error: INBOX_MESSAGES.failed };

  const db = createAdminClient();
  const row = { enabled, updated_by: user!.id, updated_at: new Date().toISOString() };
  const where = botSettingsTable(db).update(row);
  const updated = await (branchId === null ? where.is("branch_id", null) : where.eq("branch_id", branchId)).select("id");
  const result =
    updated.error || (updated.data ?? []).length > 0
      ? updated
      : await botSettingsTable(db).insert({ ...row, branch_id: branchId });
  if (result.error) {
    console.error("[whatsapp inbox] bot switch failed:", result.error.message);
    return { error: INBOX_MESSAGES.failed };
  }
  revalidateInbox();
  return { success: true };
}
