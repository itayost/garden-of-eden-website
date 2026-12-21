/**
 * What every staff inbox action starts with: the signed-in Admin or Branch
 * manager, and the conversation, which must exist and be theirs to see. Not
 * a "use server" module on purpose: exported from one, these would become
 * endpoints.
 */
import "server-only";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Db } from "@/lib/supabase/must-read";
import { isValidUUID } from "@/lib/validations/common";
import { requireInboxStaff, type InboxStaff } from "./access";
import { loadVisibleConversation, type VisibleConversation } from "./queries";

export type ActionResult = { success: true } | { error: string };

export const INBOX_MESSAGES = {
  notFound: "השיחה לא נמצאה",
  failed: "הפעולה נכשלה, נסו שוב",
  changed: "הגיעה הודעה חדשה, רעננו את הדף",
  sendFailed: "השליחה לוואטסאפ נכשלה",
  sentNotSaved: "ההודעה נשלחה, אבל לא נשמרה במסך. רעננו את הדף",
  windowClosed: "עברו 24 שעות מההודעה האחרונה של הלקוח. אפשר לשלוח רק הודעת חזרה",
  windowOpen: "אפשר עדיין לכתוב חופשי, אין צורך בהודעת חזרה",
  templateMissing: "תבנית הודעת החזרה עוד לא אושרה",
  tooMany: "נשלחו יותר מדי הודעות בשעה האחרונה, נסו שוב מאוחר יותר",
} as const;

export interface StaffContext {
  readonly db: Db;
  readonly staff: InboxStaff;
  readonly conversation: VisibleConversation;
}

export async function loadStaffConversation(conversationId: string): Promise<{ error: string } | StaffContext> {
  const access = await requireInboxStaff();
  if ("error" in access) return access;
  if (!isValidUUID(conversationId)) return { error: INBOX_MESSAGES.notFound };

  const db = createAdminClient();
  try {
    const conversation = await loadVisibleConversation(db, access.staff, conversationId);
    if (!conversation) return { error: INBOX_MESSAGES.notFound };
    return { db, staff: access.staff, conversation };
  } catch {
    // Logged by the read.
    return { error: INBOX_MESSAGES.failed };
  }
}

/** The inbox and the staff board, which counts waiting conversations. */
export function revalidateInbox(): void {
  revalidatePath("/admin/whatsapp");
  revalidatePath("/admin");
}
