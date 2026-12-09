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
 * A sentence that names the validity, such as "תוקף: 14 שבועות". The product's
 * validity is its own field (validityLabel()), shown beside the price, so a
 * typed one could only repeat it or, once the field changes, contradict it.
 */
const VALIDITY_PHRASE =
  /(^|[^\p{L}])ב?תוקף[\s:\-]*(ל-?)?(\d|חודש|חודשיים|שבוע|שבועיים|יום|יומיים|ימים|חצי שנה|שנה)/u;

export function namesValidity(text: string): boolean {
  return VALIDITY_PHRASE.test(text);
}

/**
 * The blurb without a price per session or a validity sentence. When the
 * blurb names either, that sentence (or bracketed price) is dropped. Any
 * other blurb is shown as typed. Null when nothing is left, so the screen
 * falls back to the plan kind or shows no blurb.
 */
export function shownBlurb(blurb: string | null): string | null {
  const typed = blurb?.trim() ?? "";
  if (!typed) return null;
  if (!hasSessionPrice(typed) && !namesValidity(typed)) return typed;
  const kept = typed
    .replace(/\(([^)]*)\)/g, (bracket, inner: string) => (hasSessionPrice(inner) || namesValidity(inner) ? "" : bracket))
    .split(".")
    .map((part) => part.replace(/\s+/g, " ").trim().replace(/^[,\s]+|[,\s]+$/g, ""))
    .filter((part) => part && !hasSessionPrice(part) && !namesValidity(part));
  return kept.length > 0 ? kept.join(". ") : null;
}
