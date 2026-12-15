/**
 * Stores a message the system sent by itself (a Weekly report or
 * "התגעגענו" template) in the conversation of the number it went to, so staff
 * see it on /admin/whatsapp. The conversation is made when the number has
 * none; its name is never touched. As author 'system' it moves only the
 * conversation's last system message, never its last message, wait or mode
 * (migration 20261215140000_whatsapp_system_messages.sql).
 *
 * Best effort: the message already went out, so a failure is logged and
 * returned, never thrown. Server-only.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import { normalizePhoneIL } from "@/lib/validations/common";
import { conversationsTable, messagesTable } from "./tables";

export interface SystemMessage {
  /** The number it went to, in any Israeli form the send accepted. */
  readonly phone: string;
  /** Meta's message id, when the send returned one. */
  readonly waMessageId: string | null;
  /** What staff read in the thread. */
  readonly body: string;
}

/** Null when stored, else why not. */
export async function recordSystemMessage(db: Db, message: SystemMessage): Promise<string | null> {
  const plus = normalizePhoneIL(message.phone);
  if (plus === null) return "not an Israeli phone";
  try {
    const { data, error } = await conversationsTable(db)
      .upsert({ phone: plus.slice(1) }, { onConflict: "phone" })
      .select("id")
      .single();
    if (error || !data) return `wa_conversations upsert: ${error?.message ?? "no row"}`;
    const { error: insertError } = await messagesTable(db).insert({
      conversation_id: data.id,
      wa_message_id: message.waMessageId,
      author: "system",
      staff_id: null,
      kind: "template",
      body: message.body,
      sent_at: new Date().toISOString(),
    });
    return insertError ? `wa_messages insert: ${insertError.message}` : null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}
