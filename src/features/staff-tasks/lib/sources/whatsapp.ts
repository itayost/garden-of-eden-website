import "server-only";

import { israelDateStr } from "@/lib/utils/israel-time";
import { messageText } from "@/features/service-bot/lib/message-text";
import { loadInbox } from "@/features/service-bot/lib/queries";
import type { WaitingConversation } from "../rules/whatsapp";
import type { Db } from "./db";

/** WhatsApp conversations waiting for staff, in these branches (null: all) and with no branch. */
export async function waitingConversations(db: Db, branchIds: readonly string[] | null): Promise<WaitingConversation[]> {
  // The board's caller as an inbox viewer: an admin, or a manager of these branches.
  const viewer = branchIds === null ? { role: "admin", managedBranchIds: [] } : { role: "trainer", managedBranchIds: branchIds };
  const rows = await loadInbox(db, viewer, { waitingOnly: true });
  return rows.map((row) => ({
    id: row.id,
    name: row.contact.name,
    branchIds: row.branchIds,
    preview: row.lastMessage ? messageText(row.lastMessage.kind, row.lastMessage.body) : "",
    since: israelDateStr(row.waitingSince ?? row.lastMessage?.sentAt ?? new Date().toISOString()),
  }));
}
