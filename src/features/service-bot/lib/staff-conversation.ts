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
import { canSeeConversation } from "./inbox-rules";
import { loadContact } from "./queries";
import { conversationsTable } from "./tables";

export type ActionResult = { success: true } | { error: string };

export const INBOX_MESSAGES = {
  notFound: "השיחה לא נמצאה",
  failed: "הפעולה נכשלה, נסו שוב",
  sendFailed: "השליחה לוואטסאפ נכשלה",
  sentNotSaved: "ההודעה נשלחה, אבל לא נשמרה במסך. רעננו את הדף",
  windowClosed: "עברו 24 שעות מההודעה האחרונה של הלקוח. אפשר לשלוח רק הודעת חזרה",
  windowOpen: "אפשר עדיין לכתוב חופשי, אין צורך בהודעת חזרה",
  templateMissing: "תבנית הודעת החזרה עוד לא אושרה",
  tooMany: "נשלחו יותר מדי הודעות בשעה האחרונה, נסו שוב מאוחר יותר",
} as const;

export interface StaffConversation {
  readonly id: string;
  readonly phone: string;
  readonly contactName: string | null;
  readonly lastCustomerMessageAt: string | null;
  readonly customerWaitingSince: string | null;
}

export interface StaffContext {
  readonly db: Db;
  readonly staff: InboxStaff;
  readonly conversation: StaffConversation;
}

export async function loadStaffConversation(conversationId: string): Promise<{ error: string } | StaffContext> {
  const access = await requireInboxStaff();
  if ("error" in access) return access;
  if (!isValidUUID(conversationId)) return { error: INBOX_MESSAGES.notFound };

  const db = createAdminClient();
  const { data, error } = await conversationsTable(db)
    .select("id, phone, contact_name, branch_id, last_customer_message_at, customer_waiting_since")
    .eq("id", conversationId)
    .maybeSingle();
  if (error) {
    console.error("[whatsapp inbox] conversation read failed:", error.message);
    return { error: INBOX_MESSAGES.failed };
  }
  if (!data) return { error: INBOX_MESSAGES.notFound };
  try {
    const { branchIds } = await loadContact(db, { phone: data.phone, contactName: data.contact_name, branchId: data.branch_id });
    if (!canSeeConversation(access.staff, branchIds)) return { error: INBOX_MESSAGES.notFound };
  } catch (readError) {
    console.error("[whatsapp inbox] contact read failed:", readError);
    return { error: INBOX_MESSAGES.failed };
  }
  return {
    db,
    staff: access.staff,
    conversation: {
      id: data.id,
      phone: data.phone,
      contactName: data.contact_name,
      lastCustomerMessageAt: data.last_customer_message_at,
      customerWaitingSince: data.customer_waiting_since,
    },
  };
}

/** The inbox and the staff board, which counts waiting conversations. */
export function revalidateInbox(): void {
  revalidatePath("/admin/whatsapp");
  revalidatePath("/admin");
}
