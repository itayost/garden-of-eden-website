/**
 * The WhatsApp inbox tables as the server code reads and writes them. The
 * tables come from migrations 20261213160000_whatsapp_inbox.sql and
 * 20261213170000_whatsapp_handoffs.sql; until `npm run db:types` runs after
 * them, every read goes through `typedFrom()`.
 * Server-only: the tables have no grants for the browser.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import { typedFrom } from "@/lib/supabase/helpers";

export const conversationsTable = (db: Db) => typedFrom(db, "wa_conversations");
export const messagesTable = (db: Db) => typedFrom(db, "wa_messages");
export const handoffsTable = (db: Db) => typedFrom(db, "wa_handoffs");
export const botSettingsTable = (db: Db) => typedFrom(db, "wa_bot_settings");
