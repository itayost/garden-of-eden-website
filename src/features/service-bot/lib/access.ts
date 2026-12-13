/**
 * The check every staff inbox page and action starts with. Not a "use
 * server" module on purpose: exported from one, it would become an endpoint.
 */
import "server-only";

import { getBranchScopeAction, verifyAdminOrTrainer } from "@/lib/actions/shared";
import { canUseInbox, type InboxViewer } from "./inbox-rules";

export interface InboxStaff extends InboxViewer {
  readonly userId: string;
}

export const INBOX_STAFF_ONLY = "מסך השיחות פתוח למנהלים ולמנהלי סניפים בלבד";

/** The signed-in Admin or Branch manager; anyone else gets an error. */
export async function requireInboxStaff(): Promise<{ error: string } | { staff: InboxStaff }> {
  const { error, user, profile } = await verifyAdminOrTrainer();
  if (error) return { error };
  const scope = await getBranchScopeAction();
  if ("error" in scope) return { error: scope.error };

  const staff: InboxStaff = {
    userId: user!.id,
    isAdmin: profile!.role === "admin",
    managedBranchIds: scope.data.managedBranchIds,
  };
  return canUseInbox(staff) ? { staff } : { error: INBOX_STAFF_ONLY };
}
