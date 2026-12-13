/**
 * Stores the customer messages of one webhook: finds or makes the
 * conversation of each phone, then inserts the message once (Meta's message
 * id is unique, so a webhook delivered twice adds nothing; a trigger moves
 * the conversation's last customer message time in the same insert).
 *
 * A message the database refuses as data (SQLSTATE class 22 or 23) is logged
 * and skipped, so one bad message never blocks the webhook. Any other failed
 * write throws, so the route answers an error and Meta delivers the webhook
 * again. Returns the conversations that got a new message, for the bot.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import type { InboundMessage } from "@/lib/whatsapp/inbound";
import { conversationsTable, messagesTable } from "./tables";

interface DbError {
  readonly code?: string;
  readonly message: string;
}

class RefusedData extends Error {}

function throwIfFailed(error: DbError | null, what: string): void {
  if (!error) return;
  const text = `${what}: ${error.message}`;
  throw /^2[23]/.test(error.code ?? "") ? new RefusedData(text) : new Error(text);
}

async function conversationIdFor(db: Db, message: InboundMessage): Promise<string> {
  const row = {
    phone: message.phone,
    updated_at: new Date().toISOString(),
    // Left out when Meta sent no name, so a known name is not erased.
    ...(message.contactName ? { contact_name: message.contactName } : {}),
  };
  const { data, error } = await conversationsTable(db).upsert(row, { onConflict: "phone" }).select("id").single();
  throwIfFailed(error, "wa_conversations upsert");
  if (!data) throw new Error("wa_conversations upsert: no row");
  return data.id as string;
}

/** The conversation's id when the message is new, null when Meta sent it before. */
async function recordOne(db: Db, message: InboundMessage): Promise<string | null> {
  const conversationId = await conversationIdFor(db, message);
  const { data, error } = await messagesTable(db).upsert(
    {
      conversation_id: conversationId,
      wa_message_id: message.waMessageId,
      author: "customer",
      kind: message.kind,
      body: message.body,
      sent_at: message.sentAt,
    },
    { onConflict: "wa_message_id", ignoreDuplicates: true },
  )
    .select("id");
  throwIfFailed(error, "wa_messages insert");
  return (data ?? []).length > 0 ? conversationId : null;
}

export async function recordInbound(db: Db, messages: readonly InboundMessage[]): Promise<string[]> {
  let fresh: readonly string[] = [];
  // One at a time: two messages of one phone in a payload share a conversation row.
  for (const message of messages) {
    try {
      const conversationId = await recordOne(db, message);
      if (conversationId && !fresh.includes(conversationId)) fresh = [...fresh, conversationId];
    } catch (error) {
      if (!(error instanceof RefusedData)) throw error;
      console.error("[WhatsApp Webhook] message skipped, the database refused it:", message.waMessageId, error.message);
    }
  }
  return [...fresh];
}
