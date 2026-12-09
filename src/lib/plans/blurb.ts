/**
 * A plan product's blurb as parents and staff read it. The academy shows no
 * price per session anywhere (owner, 2026-11-25 for the landing cards,
 * 2026-12-09 for every screen): the catalog sells a plan at its price.
 */

/** A price per session, such as "125 ₪ לאימון" or "(90 ₪ למפגש)". */
export function hasSessionPrice(text: string): boolean {
  return /\d/.test(text) && /(₪|ש"ח|שקל)/.test(text) && /ל(אימון|מפגש)/.test(text);
}

/**
 * The blurb without a price per session. When the blurb names one, that
 * sentence or bracket is dropped, and so is a "תוקף:" sentence, which every
 * screen already shows beside the price. A blurb with no price per session is
 * shown as typed. Null when nothing is left, so the screen falls back to the
 * plan kind or shows no blurb.
 */
export function shownBlurb(blurb: string | null): string | null {
  const typed = blurb?.trim() ?? "";
  if (!typed) return null;
  if (!hasSessionPrice(typed)) return typed;
  const kept = typed
    .replace(/\(([^)]*)\)/g, (bracket, inner: string) => (hasSessionPrice(inner) ? "" : bracket))
    .split(".")
    .map((part) => part.replace(/\s+/g, " ").trim().replace(/^[,\s]+|[,\s]+$/g, ""))
    .filter((part) => part && !hasSessionPrice(part) && !part.startsWith("תוקף"));
  return kept.length > 0 ? kept.join(". ") : null;
}
