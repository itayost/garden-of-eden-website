/**
 * The WhatsApp inbox tables as the server code reads and writes them. The
 * tables come from migration 20261213160000_whatsapp_inbox.sql; until
 * `npm run db:types` runs after it, the rows are typed here and every read
 * goes through `typedFrom()`. Server-only: the tables have no grants for the
 * browser.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import { typedFrom } from "@/lib/supabase/helpers";

export type ConversationMode = "bot" | "staff";
export type MessageAuthor = "customer" | "bot" | "staff";

export interface ConversationRow {
  readonly id: string;
  readonly phone: string;
  readonly contact_name: string | null;
  readonly mode: ConversationMode;
  readonly branch_id: string | null;
  readonly last_customer_message_at: string | null;
  readonly last_staff_message_at: string | null;
  readonly staff_read_at: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface MessageRow {
  readonly id: string;
  readonly conversation_id: string;
  readonly wa_message_id: string | null;
  readonly direction: "in" | "out";
  readonly author: MessageAuthor;
  readonly staff_id: string | null;
  readonly kind: string;
  readonly body: string | null;
  readonly sent_at: string;
  readonly created_at: string;
}

export const conversationsTable = (db: Db) => typedFrom(db, "wa_conversations");
export const messagesTable = (db: Db) => typedFrom(db, "wa_messages");
export const botSettingsTable = (db: Db) => typedFrom(db, "wa_bot_settings");
