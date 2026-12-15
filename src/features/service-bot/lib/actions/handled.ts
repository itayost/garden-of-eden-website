"use server";

/**
 * "טופל": gives the conversation back to the bot, stops it waiting and
 * closes its open handoff, in one transaction (wa_mark_handled). It applies
 * only while the conversation's last message is the one the screen showed,
 * so a message that came in since is never hidden.
 */
import { isValidUUID } from "@/lib/validations/common";
import { INBOX_MESSAGES, loadStaffConversation, revalidateInbox, type ActionResult } from "../staff-conversation";
import { markHandledRpc } from "../tables";

export async function markHandledAction(conversationId: string, shownLastMessageId: string | null): Promise<ActionResult> {
  if (shownLastMessageId !== null && !isValidUUID(shownLastMessageId)) return { error: INBOX_MESSAGES.changed };
  const context = await loadStaffConversation(conversationId);
  if ("error" in context) return context;

  const { data: applied, error } = await markHandledRpc(context.db, {
    p_conversation_id: context.conversation.row.id,
    p_shown_last_message_id: shownLastMessageId,
    p_staff_id: context.staff.userId,
  });
  if (error) {
    console.error("[whatsapp inbox] mark handled failed:", error.message);
    return { error: INBOX_MESSAGES.failed };
  }
  if (!applied) return { error: INBOX_MESSAGES.changed };
  revalidateInbox();
  return { success: true };
}
