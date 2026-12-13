import "server-only";

import { israelDateStr } from "@/lib/utils/israel-time";
import { messageText } from "@/features/service-bot/lib/message-text";
import { loadInbox } from "@/features/service-bot/lib/queries";
import type { WaitingConversation } from "../rules/whatsapp";
import type { Db } from "./db";

/** WhatsApp conversations waiting for staff, in these branches (null: all) and with no branch. */
export async function waitingConversations(db: Db, branchIds: readonly string[] | null): Promise<WaitingConversation[]> {
  const rows = await loadInbox(db, { isAdmin: branchIds === null, managedBranchIds: branchIds ?? [] }, { waitingOnly: true });
  return rows.flatMap((row) =>
    row.waitingSince === null
      ? []
      : [
          {
            id: row.id,
            name: row.contact.name,
            branchIds: row.branchIds,
            preview: row.lastMessage ? messageText(row.lastMessage.kind, row.lastMessage.body) : "",
            since: israelDateStr(row.waitingSince),
          },
        ],
  );
}
