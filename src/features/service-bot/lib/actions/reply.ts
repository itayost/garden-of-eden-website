"use server";

/**
 * Staff replies from the chat screen: free text while Meta's 24-hour window
 * is open, else the approved callback template. Either one is stored with
 * who wrote it; the database then puts the conversation in staff mode and
 * ends its wait, so the bot stays silent until someone marks it handled.
 */
import { checkRateLimit } from "@/lib/rate-limit";
import { sendTextMessage } from "@/lib/whatsapp/client";
import type { WhatsAppResult } from "@/lib/whatsapp/api";
import { sendStaffReply, staffReplyTemplateConfigured } from "@/lib/whatsapp/plan-templates";
import { inServiceWindow, replyProblem } from "../inbox-rules";
import { staffReplyGreeting, staffReplyText } from "../staff-reply";
import {
  INBOX_MESSAGES,
  loadStaffConversation,
  revalidateInbox,
  type ActionResult,
  type StaffContext,
} from "../staff-conversation";
import { recordOutgoing, sendSafely } from "../outgoing";

/** Staff sends are capped per person: 60 an hour. */
async function overLimit(context: StaffContext): Promise<boolean> {
  const limit = await checkRateLimit(`staff-whatsapp:${context.staff.userId}`, "staff_whatsapp");
  return limit.rateLimited;
}

/** Stores what went out; the trigger moves the conversation. */
async function recordSent(
  context: StaffContext,
  sent: WhatsAppResult,
  kind: "text" | "template",
  body: string,
): Promise<ActionResult> {
  if (!sent.success) {
    console.error("[whatsapp inbox] send failed:", sent.error);
    return { error: INBOX_MESSAGES.sendFailed };
  }
  const error = await recordOutgoing(context.db, {
    conversationId: context.conversation.row.id,
    sent,
    author: "staff",
    staffId: context.staff.userId,
    kind,
    body,
  });
  revalidateInbox();
  if (error) {
    console.error("[whatsapp inbox] storing a sent reply failed:", error);
    return { error: INBOX_MESSAGES.sentNotSaved };
  }
  return { success: true };
}

export async function sendStaffReplyAction(conversationId: string, text: string): Promise<ActionResult> {
  const context = await loadStaffConversation(conversationId);
  if ("error" in context) return context;
  const problem = replyProblem(text);
  if (problem) return { error: problem };
  if (!inServiceWindow(context.conversation.lastCustomerMessageAt, new Date())) {
    return { error: INBOX_MESSAGES.windowClosed };
  }
  if (await overLimit(context)) return { error: INBOX_MESSAGES.tooMany };

  const body = text.trim();
  const sent = await sendSafely(() => sendTextMessage(context.conversation.phone, body));
  return recordSent(context, sent, "text", body);
}

export async function sendStaffCallbackAction(conversationId: string): Promise<ActionResult> {
  const context = await loadStaffConversation(conversationId);
  if ("error" in context) return context;
  if (inServiceWindow(context.conversation.lastCustomerMessageAt, new Date())) {
    return { error: INBOX_MESSAGES.windowOpen };
  }
  if (!staffReplyTemplateConfigured()) return { error: INBOX_MESSAGES.templateMissing };
  if (await overLimit(context)) return { error: INBOX_MESSAGES.tooMany };

  const greeting = staffReplyGreeting(context.conversation.contactName);
  const sent = await sendSafely(() => sendStaffReply(context.conversation.phone, { greeting }));
  return recordSent(context, sent, "template", staffReplyText(greeting));
}
