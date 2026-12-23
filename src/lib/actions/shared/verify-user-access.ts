"use server";

import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { isAccountBlocked } from "@/lib/auth/account-block";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";

/**
 * Result of user access verification.
 * On success, returns the authenticated supabase client for reuse.
 */
export type UserAccessResult =
  | { authorized: true; supabase: SupabaseClient }
  | { authorized: false; supabase: SupabaseClient };

/**
 * Verify the current user has access to the given userId's data.
 *
 * - If the caller IS the target user, access is granted (self-access).
 * - If the caller is NOT the target user, access is granted only if
 *   the caller is an admin, or a trainer of one of the target's branches.
 * - If the caller is not authenticated, access is denied.
 *
 * Returns the supabase client so callers can reuse it for subsequent queries
 * without creating a second client instance.
 *
 * @example
 * ```ts
 * const { authorized, supabase } = await verifyUserAccess(userId);
 * if (!authorized) return [];
 * // proceed with supabase queries
 * ```
 */
export async function verifyUserAccess(
  userId: string
): Promise<UserAccessResult> {
  const supabase = await createClient();

  const user = await getCurrentUser();

  if (!user) {
    return { authorized: false, supabase };
  }

  // Self-access is always allowed
  if (user.id === userId) {
    return { authorized: true, supabase };
  }

  // For cross-user access, verify caller is trainer or admin
  const profile = await getCurrentProfile();

  if (
    !profile ||
    isAccountBlocked(profile) ||
    !profile.role ||
    !["trainer", "admin"].includes(profile.role)
  ) {
    return { authorized: false, supabase };
  }

  if (await assertTraineeInScope(userId)) {
    return { authorized: false, supabase };
  }

  return { authorized: true, supabase };
}
