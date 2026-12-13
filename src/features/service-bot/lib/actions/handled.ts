"use server";

/**
 * "טופל": gives the conversation back to the bot, stops it waiting and
 * closes its open handoff. It applies only to the conversation as the screen
 * showed it: if a customer message arrived since, nothing changes and staff
 * are asked to refresh, so a new message is never hidden.
 */
import { INBOX_MESSAGES, loadStaffConversation, revalidateInbox, type ActionResult } from "../staff-conversation";
import { conversationsTable, handoffsTable } from "../tables";

const CHANGED = "הגיעה הודעה חדשה, רעננו את הדף";

export async function markHandledAction(conversationId: string, shownWaitingSince: string | null): Promise<ActionResult> {
  const context = await loadStaffConversation(conversationId);
  if ("error" in context) return context;
  const { db, staff, conversation } = context;
  if (conversation.customerWaitingSince !== shownWaitingSince) return { error: CHANGED };

  const now = new Date().toISOString();
  const update = conversationsTable(db)
    .update({ mode: "bot", customer_waiting_since: null, updated_at: now })
    .eq("id", conversation.id);
  const moved = await (shownWaitingSince === null
    ? update.is("customer_waiting_since", null)
    : update.eq("customer_waiting_since", shownWaitingSince)
  ).select("id");
  if (moved.error) {
    console.error("[whatsapp inbox] mark handled failed:", moved.error.message);
    return { error: INBOX_MESSAGES.failed };
  }
  if ((moved.data ?? []).length === 0) return { error: CHANGED };

  const closed = await handoffsTable(db)
    .update({ closed_at: now, closed_by: staff.userId })
    .eq("conversation_id", conversation.id)
    .is("closed_at", null);
  revalidateInbox();
  if (closed.error) {
    console.error("[whatsapp inbox] closing the handoff failed:", closed.error.message);
    return { error: INBOX_MESSAGES.failed };
  }
  return { success: true };
}
