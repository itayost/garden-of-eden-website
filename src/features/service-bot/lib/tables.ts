/**
 * The WhatsApp inbox tables as the server code reads and writes them. The
 * tables come from migrations 20261213160000_whatsapp_inbox.sql,
 * 20261213170000_whatsapp_handoffs.sql and
 * 20261215140000_whatsapp_system_messages.sql (author 'system'); until
 * `npm run db:types` runs after them, every read goes through `typedFrom()`.
 * Server-only: the tables have no grants for the browser.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import { typedFrom } from "@/lib/supabase/helpers";

export const conversationsTable = (db: Db) => typedFrom(db, "wa_conversations");
export const messagesTable = (db: Db) => typedFrom(db, "wa_messages");
export const handoffsTable = (db: Db) => typedFrom(db, "wa_handoffs");
export const botSettingsTable = (db: Db) => typedFrom(db, "wa_bot_settings");

/** wa_mark_handled (migration 20261213170000): true when it applied, false when a message came in since. */
export function markHandledRpc(
  db: Db,
  args: { p_conversation_id: string; p_shown_last_message_id: string | null; p_staff_id: string },
): PromiseLike<{ data: boolean | null; error: { message: string } | null }> {
  // Not in the generated types until `npm run db:types` runs after the migration.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (db as any).rpc("wa_mark_handled", args);
}

/** wa_open_handoff (migration 20261213170000): true when it applied, false when a message came in or staff took over. */
export function openHandoffRpc(
  db: Db,
  args: {
    p_conversation_id: string;
    p_answered_message_id: string | null;
    p_reason: string;
    p_summary: string;
    p_branch_id: string | null;
  },
): PromiseLike<{ data: boolean | null; error: { message: string } | null }> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (db as any).rpc("wa_open_handoff", args);
}
