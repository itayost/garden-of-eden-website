import { createHmac } from "crypto";
import { safeEqualUtf8 } from "@/lib/security/safe-equal";
import { VIEW_AS_TOKEN_PREFIX, peekViewAs, type ViewAsClaim } from "./rules";

/**
 * The view-as cookie: `viewas.<staffId>.<traineeId>.<expiry>.<mac>`, signed
 * with the plan token secret under its own MAC domain, so no renewal, report
 * or agreement MAC can be moved under it (and five parts never parse as one of
 * theirs). Binding the staff id means a cookie copied to another staff
 * member's browser opens nothing. Pure: the caller passes the clock and the
 * secret.
 */
const DOMAIN = "view-as";

function mac(staffId: string, traineeId: string, expiresAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`${DOMAIN}.${staffId}.${traineeId}.${expiresAt}`).digest("hex");
}

export function signViewAsToken(staffId: string, traineeId: string, expiresAtUnix: number, secret: string): string {
  return `${VIEW_AS_TOKEN_PREFIX}.${staffId}.${traineeId}.${expiresAtUnix}.${mac(staffId, traineeId, expiresAtUnix, secret)}`;
}

export function verifyViewAsToken(token: string | undefined, nowUnix: number, secret: string): ViewAsClaim | null {
  const claim = peekViewAs(token, nowUnix);
  if (!claim || !token) return null;
  const signature = token.split(".")[4];
  return safeEqualUtf8(signature, mac(claim.staffId, claim.traineeId, claim.expiresAt, secret)) ? claim : null;
}
