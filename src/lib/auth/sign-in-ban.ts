import "server-only";

import type { createAdminClient } from "@/lib/supabase/admin";
import { isAccountBlocked, type AccountState } from "./account-block";

/** Supabase has no endless ban, so a block runs a hundred years. */
const BAN_DURATION = "876000h";

/** The Auth fields that move an account in or out of the block; none when it stays where it is. */
export function signInBanChange(before: AccountState, after: AccountState): { ban_duration?: string } {
  const blocked = isAccountBlocked(after);
  if (blocked === isAccountBlocked(before)) return {};
  return { ban_duration: blocked ? BAN_DURATION : "none" };
}

/**
 * Keeps Supabase Auth in step with isAccountBlocked(): a blocked user gets no
 * new code and no refreshed session, so what they are signed in to ends within
 * the hour even outside the app's own checks. Does nothing when the change
 * does not move the account in or out of the block. Returns false when Auth
 * refused; call it before the profile write, so a failure changes nothing.
 */
export async function syncSignInBan(
  db: ReturnType<typeof createAdminClient>,
  userId: string,
  before: AccountState,
  after: AccountState,
): Promise<boolean> {
  const change = signInBanChange(before, after);
  if (!change.ban_duration) return true;
  const { error } = await db.auth.admin.updateUserById(userId, change);
  if (error) console.error("[sign-in-ban] update failed:", error.message);
  return !error;
}
