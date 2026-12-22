/** The profile fields that decide whether an account may be used at all. */
export interface AccountState {
  readonly role: string | null;
  readonly is_active: boolean | null;
  readonly deleted_at: string | null;
}

/**
 * Whether this account is shut out of the app: a deleted user of any role, and
 * a trainer or admin whose account was switched off. A switched-off trainee is
 * not shut out: they still sign in, and lose only what reads `is_active`
 * (booking, surveys, the weekly report).
 */
export function isAccountBlocked(account: AccountState): boolean {
  if (account.deleted_at !== null) return true;
  const staff = account.role === "admin" || account.role === "trainer";
  return staff && account.is_active === false;
}

/** The login page's query param that says why the session ended. */
export const BLOCKED_PARAM = "blocked";
export const BLOCKED_LOGIN_URL = `/auth/login?${BLOCKED_PARAM}=1`;

/** Shown on the login page, and when Supabase refuses a banned user a code. */
export const ACCOUNT_BLOCKED_TEXT = "החשבון חסום. פנו למועדון";

/** Supabase's session cookies, in one piece or in chunks (`.0`, `.1`). */
export function isSessionCookie(name: string): boolean {
  return /^sb-.+-auth-token(\.\d+)?$/.test(name);
}
