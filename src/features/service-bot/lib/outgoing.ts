/**
 * What staff and the bot send from the system's number: the send, with a
 * thrown failure (no config, network) turned into a result, and the stored
 * message, from which the database moves the conversation. Server-only, not
 * a "use server" module.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import type { WhatsAppResult } from "@/lib/whatsapp/api";
import { messagesTable } from "./tables";

export async function sendSafely(work: () => Promise<WhatsAppResult>): Promise<WhatsAppResult> {
  try {
    return await work();
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export interface OutgoingMessage {
  readonly conversationId: string;
  readonly sent: WhatsAppResult;
  readonly author: "bot" | "staff" | "system";
  readonly staffId: string | null;
  readonly kind: "text" | "template";
  readonly body: string;
}

/** Stores a message that went out; the database error's text when it could not. */
export async function recordOutgoing(db: Db, message: OutgoingMessage): Promise<string | null> {
  const { error } = await messagesTable(db).insert({
    conversation_id: message.conversationId,
    wa_message_id: message.sent.messageId ?? null,
    author: message.author,
    staff_id: message.staffId,
    kind: message.kind,
    body: message.body,
    sent_at: new Date().toISOString(),
  });
  return error?.message ?? null;
}
