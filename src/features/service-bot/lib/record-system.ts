/**
 * Stores a message the system sent by itself (a Weekly report or
 * "התגעגענו" template) in the conversation of the number it went to, so staff
 * see it on /admin/whatsapp. The conversation is made when the number has
 * none; its name is never touched. As author 'system' it moves only the
 * conversation's last system message, never its last message, wait or mode
 * (migration 20261215140000_whatsapp_system_messages.sql).
 *
 * Best effort: the message already went out, so a failure is logged under
 * `logTag`, never thrown. Server-only.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import type { WhatsAppResult } from "@/lib/whatsapp/api";
import { normalizeLeadPhone } from "@/lib/validations/leads";
import { recordOutgoing } from "./outgoing";
import { conversationsTable } from "./tables";

export interface SystemMessage {
  /** The number it went to, in any Israeli form the send accepted. */
  readonly phone: string;
  readonly sent: WhatsAppResult;
  /** What staff read in the thread. */
  readonly body: string;
}

async function storeSystemMessage(db: Db, message: SystemMessage): Promise<string | null> {
  const waPhone = normalizeLeadPhone(message.phone);
  if (waPhone === null) return "not an Israeli mobile number";
  const { data, error } = await conversationsTable(db).upsert({ phone: waPhone }, { onConflict: "phone" }).select("id").single();
  if (error || !data) return `wa_conversations upsert: ${error?.message ?? "no row"}`;
  return recordOutgoing(db, {
    conversationId: data.id as string,
    sent: message.sent,
    author: "system",
    staffId: null,
    kind: "template",
    body: message.body,
  });
}

export async function recordSystemMessage(db: Db, message: SystemMessage, logTag: string): Promise<void> {
  const problem = await storeSystemMessage(db, message).catch((error: unknown) =>
    error instanceof Error ? error.message : String(error),
  );
  if (problem) console.error(`${logTag} inbox copy failed:`, problem);
}
