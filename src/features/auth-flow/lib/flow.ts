/**
 * Pure rules of the sign-in flow: which step an address shows, how the code
 * boxes fill, and when the hand-off into the trainee area plays.
 */

export type FlowStep = "phone" | "code";

export const OTP_LENGTH = 6;

export function stepForPath(pathname: string): FlowStep {
  return pathname.replace(/\/+$/, "") === "/auth/verify" ? "code" : "phone";
}

/**
 * The code boxes after typing or pasting `raw` into box `index`. A box's
 * digit is selected on focus, so typing replaces it; a paste or a WhatsApp
 * autofill of the whole code spreads across the boxes from there.
 */
export function fillDigits(
  digits: readonly string[],
  index: number,
  raw: string,
): { digits: string[]; focus: number } {
  const typed = raw.replace(/\D/g, "");
  const next = [...digits];
  if (!typed) {
    next[index] = "";
    return { digits: next, focus: index };
  }
  const placed = typed.slice(0, digits.length - index);
  [...placed].forEach((digit, i) => {
    next[index + i] = digit;
  });
  return { digits: next, focus: Math.min(index + placed.length, digits.length - 1) };
}

/**
 * The trainee area draws its first frame to match the flow's last one when
 * this cookie is set. It lives 30 seconds, long enough for the page load.
 */
export const ARRIVAL_COOKIE = "goe_arrival";

export function playsArrival(redirect: string): boolean {
  return redirect === "/dashboard" || redirect.startsWith("/dashboard/");
}

export function arrivalCookie(): string {
  return `${ARRIVAL_COOKIE}=1; Max-Age=30; Path=/; SameSite=Lax`;
}

export function clearedArrivalCookie(): string {
  return `${ARRIVAL_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
}
