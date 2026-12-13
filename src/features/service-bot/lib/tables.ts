/**
 * The WhatsApp inbox tables as the server code reads and writes them. The
 * tables come from migration 20261213160000_whatsapp_inbox.sql; until
 * `npm run db:types` runs after it, every read goes through `typedFrom()`.
 * Server-only: the tables have no grants for the browser.
 */
import "server-only";

import type { Db } from "@/lib/supabase/must-read";
import { typedFrom } from "@/lib/supabase/helpers";

export const conversationsTable = (db: Db) => typedFrom(db, "wa_conversations");
export const messagesTable = (db: Db) => typedFrom(db, "wa_messages");
