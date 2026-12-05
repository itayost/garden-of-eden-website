import { UUID_REGEX } from "@/lib/validations/common";
import type { BranchScope } from "@/lib/branches/branch-scope";

/**
 * View as player: a staff member sees the trainee area exactly as one Trainee
 * sees it, read only. Their own session is never replaced; a signed cookie
 * names the Trainee and the middleware lets them into /dashboard while it
 * lasts. Pure rules, safe to import from the middleware (no Node APIs).
 */

export const VIEW_AS_COOKIE = "goe_view_as";
/** Set by the middleware on a trainee-area request it let a staff member into. */
export const VIEW_AS_HEADER = "x-goe-view-as";
/** Marks the middleware's refusal of a write, so the banner can explain it. */
export const VIEW_AS_BLOCKED_HEADER = "x-goe-view-as-blocked";
export const VIEW_AS_TTL_SECONDS = 30 * 60;
/** The one write a viewer may send from the trainee area: leaving. */
export const VIEW_AS_EXIT_PATH = "/api/view-as/exit";

/** Most search results the picker shows; its hint names the number. */
export const VIEW_AS_SEARCH_LIMIT = 20;
export const VIEW_AS_TOKEN_PREFIX = "viewas";

const EXPIRY_PATTERN = /^[1-9]\d*$/;
const READ_METHODS: ReadonlySet<string> = new Set(["GET", "HEAD", "OPTIONS"]);

export interface ViewAsClaim {
  staffId: string;
  traineeId: string;
  expiresAt: number;
}

/**
 * The token's parts when it is well formed and unexpired. Does NOT check the
 * signature: the middleware uses it only to route, and every read of the
 * Trainee's data goes through verifyViewAsToken() on the server.
 */
export function peekViewAs(token: string | undefined, nowUnix: number): ViewAsClaim | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [prefix, staffId, traineeId, expiresRaw] = parts;
  if (prefix !== VIEW_AS_TOKEN_PREFIX) return null;
  if (!UUID_REGEX.test(staffId) || !UUID_REGEX.test(traineeId)) return null;
  if (!EXPIRY_PATTERN.test(expiresRaw)) return null;
  const expiresAt = Number(expiresRaw);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= nowUnix) return null;
  return { staffId, traineeId, expiresAt };
}

export function isTraineeAreaPath(pathname: string): boolean {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

function refererPath(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).pathname;
  } catch {
    return null;
  }
}

/**
 * Whether the middleware refuses this request while a view is open.
 *
 * A server action is a POST to the page it was called from. Those go through
 * with the view-as header, which leaves them no staff identity (no user, no
 * session: src/features/view-as/lib/request.ts), so a read the trainee area
 * converted to getSubject() answers for the Trainee and every write finds
 * nobody signed in. Any other write to a trainee page, and any write sent from
 * one (an upload carries the page as its referer), is refused here. Staff
 * writes from the admin area in another tab are left alone.
 */
export function blocksInViewAs(request: {
  method: string;
  pathname: string;
  referer: string | null;
  serverAction: boolean;
}): boolean {
  if (READ_METHODS.has(request.method.toUpperCase())) return false;
  if (request.pathname === VIEW_AS_EXIT_PATH) return false;
  if (isTraineeAreaPath(request.pathname)) return !request.serverAction;
  const from = refererPath(request.referer);
  return from !== null && isTraineeAreaPath(from);
}

/**
 * Why this caller may not view this profile, or null. Every staff member may
 * (owner, 2026-12-04): an Admin any Trainee, a trainer or Branch manager only
 * the Trainees of their branches.
 */
export function viewAsRefusal(input: {
  actorRole: string | null;
  target: { role: string | null; deleted: boolean } | null;
  inScope: boolean;
}): string | null {
  if (input.actorRole !== "admin" && input.actorRole !== "trainer") return "רק צוות יכול לצפות כשחקן";
  if (!input.target || input.target.deleted) return "השחקן לא נמצא";
  if (input.target.role !== "trainee") return "אפשר לצפות רק כשחקן";
  if (!input.inScope) return "השחקן לא שייך לסניפים שלך";
  return null;
}

/** Whole minutes left, rounded up, for the banner. */
export function minutesLeft(expiresAtUnix: number, nowUnix: number): number {
  return Math.max(0, Math.ceil((expiresAtUnix - nowUnix) / 60));
}

export type PickerSearch = { kind: "none" } | { kind: "name"; text: string } | { kind: "phone"; digits: string };

const MAX_SEARCH_LENGTH = 40;

/**
 * What the player picker searches for. A term of digits (with spaces, dashes
 * or a plus) is a phone, matched on its digits after the leading 0 or 972; any
 * other term is a name, with the characters PostgREST reads as filter syntax
 * removed. Under two letters, or three digits, it searches nothing.
 */
export function pickerSearch(raw: string): PickerSearch {
  const term = raw.trim();
  if (/^[\d\s\-+]+$/.test(term)) {
    const digits = term.replace(/\D/g, "").replace(/^972/, "").replace(/^0/, "");
    return digits.length >= 3 ? { kind: "phone", digits: digits.slice(0, 12) } : { kind: "none" };
  }
  const text = term.replace(/[%_*,()\\]/g, "").slice(0, MAX_SEARCH_LENGTH).trim();
  return text.length >= 2 ? { kind: "name", text } : { kind: "none" };
}

/** The longest term the picker's search box takes. */
export const PICKER_INPUT_MAX = 60;

export type PickerHint = "name_short" | "phone_short" | "no_letters";

/**
 * Why a typed term searches nothing yet, for the hint under the box, or null
 * when it searches (or nothing is typed: the picker shows the recent list).
 * Follows pickerSearch(), so the hint and the search never disagree.
 */
export function pickerHint(raw: string): PickerHint | null {
  const term = raw.trim();
  if (term === "" || pickerSearch(term).kind !== "none") return null;
  if (/^[\d\s\-+]+$/.test(term)) return "phone_short";
  if (term.replace(/[%_*,()\\\s]/g, "") === "") return "no_letters";
  return "name_short";
}

export const PICKER_HINT_TEXT: Record<PickerHint, string> = {
  name_short: "הקלידו לפחות שתי אותיות של השם",
  phone_short: "לחיפוש לפי טלפון הקלידו עוד ספרות",
  no_letters: "חפשו לפי שם או מספר טלפון",
};

/** The message for a request that never got an answer. */
export function connectionFailureText(online: boolean): string {
  return online ? "משהו השתבש בדרך לשרת. נסו שוב" : "אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב";
}

/**
 * The branches a picker search is limited to: the chosen one when the caller
 * may see it, else the caller's own; null for an Admin with no branch chosen
 * (every Trainee). An empty list finds nobody.
 */
export function searchBranchIds(scope: BranchScope, branchId: string | null): string[] | null {
  if (branchId !== null) return scope.kind === "all" || scope.ids.includes(branchId) ? [branchId] : [];
  return scope.kind === "all" ? null : [...scope.ids];
}
