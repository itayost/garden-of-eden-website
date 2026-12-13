"use server";

/**
 * "טופל": closes the conversation's open handoff, gives it back to the bot,
 * and stamps it handled, so it stops waiting until the customer writes again.
 */
import { INBOX_MESSAGES, loadStaffConversation, revalidateInbox, type ActionResult } from "../staff-conversation";
import { conversationsTable, handoffsTable } from "../tables";

export async function markHandledAction(conversationId: string): Promise<ActionResult> {
  const context = await loadStaffConversation(conversationId);
  if ("error" in context) return context;
  const { db, staff, conversation } = context;

  const now = new Date().toISOString();
  const [closed, moved] = await Promise.all([
    handoffsTable(db)
      .update({ closed_at: now, closed_by: staff.userId })
      .eq("conversation_id", conversation.id)
      .is("closed_at", null),
    conversationsTable(db).update({ mode: "bot", handled_at: now, updated_at: now }).eq("id", conversation.id),
  ]);
  const failed = closed.error ?? moved.error;
  if (failed) {
    console.error("[whatsapp inbox] mark handled failed:", failed.message);
    return { error: INBOX_MESSAGES.failed };
  }
  revalidateInbox();
  return { success: true };
}
