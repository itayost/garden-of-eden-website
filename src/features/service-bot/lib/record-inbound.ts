/**
 * Stores the customer messages of one webhook: finds or makes the
 * conversation of each phone, then inserts the message once (Meta's message
 * id is unique, so a webhook delivered twice adds nothing). Throws on a
 * failed write, so the route answers an error and Meta delivers the webhook
 * again.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import type { InboundMessage } from "@/lib/whatsapp/inbound";
import { conversationsTable, messagesTable } from "./tables";

export interface RecordedMessage {
  readonly conversationId: string;
  readonly messageId: string;
  readonly message: InboundMessage;
}

async function conversationIdFor(db: Db, message: InboundMessage): Promise<string> {
  const row = {
    phone: message.phone,
    updated_at: new Date().toISOString(),
    // Left out when Meta sent no name, so a known name is not erased.
    ...(message.contactName ? { contact_name: message.contactName } : {}),
  };
  const { data, error } = await conversationsTable(db).upsert(row, { onConflict: "phone" }).select("id").single();
  if (error || !data) throw new Error(`wa_conversations upsert: ${error?.message ?? "no row"}`);
  return data.id as string;
}

async function recordOne(db: Db, message: InboundMessage): Promise<RecordedMessage | null> {
  const conversationId = await conversationIdFor(db, message);
  const { data, error } = await messagesTable(db)
    .upsert(
      {
        conversation_id: conversationId,
        wa_message_id: message.waMessageId,
        direction: "in",
        author: "customer",
        kind: message.kind,
        body: message.body,
        sent_at: message.sentAt,
      },
      { onConflict: "wa_message_id", ignoreDuplicates: true },
    )
    .select("id");
  if (error) throw new Error(`wa_messages insert: ${error.message}`);
  const inserted = (data ?? []) as { id: string }[];
  if (inserted.length === 0) return null;

  // Only forward: a message Meta delivers late never moves the time back.
  const { error: stampError } = await conversationsTable(db)
    .update({ last_customer_message_at: message.sentAt })
    .eq("id", conversationId)
    .or(`last_customer_message_at.is.null,last_customer_message_at.lt.${message.sentAt}`);
  if (stampError) throw new Error(`wa_conversations stamp: ${stampError.message}`);

  return { conversationId, messageId: inserted[0].id, message };
}

/** The messages that were new, in the order given. */
export async function recordInbound(db: Db, messages: readonly InboundMessage[]): Promise<RecordedMessage[]> {
  let recorded: readonly RecordedMessage[] = [];
  // One at a time: two messages of one phone in a payload share a conversation row.
  for (const message of messages) {
    const result = await recordOne(db, message);
    if (result) recorded = [...recorded, result];
  }
  return [...recorded];
}
