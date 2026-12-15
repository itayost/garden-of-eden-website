/**
 * A plan product's blurb as parents and staff read it. The academy shows no
 * price per session anywhere (owner, 2026-11-25 for the landing cards,
 * 2026-12-09 for every screen): the catalog sells a plan at its price.
 */

/** An amount in shekels: "125 ₪", "₪210", "100 ש"ח", "100 ש״ח", "100 שח", "150 שקל". */
const PRICE = String.raw`(?:₪\s*\d[\d,.]*|\d[\d,.]*\s*(?:₪|ש["״]?ח(?![א-ת])|שקל(?:ים)?(?![א-ת])))`;
/** "לאימון", "למפגש", "לכל אימון", but not the plural "למפגשים". */
const PER_SESSION = String.raw`ל(?:כל\s+)?(?:אימון|מפגש)(?![א-ת])`;
const SESSION_PRICE = new RegExp(`${PRICE}\\s*${PER_SESSION}|${PER_SESSION}\\s*:?\\s*${PRICE}`);

/** A price per session, such as "125 ₪ לאימון", "(90 ₪ למפגש)" or "לאימון: 150 ₪". */
export function hasSessionPrice(text: string): boolean {
  return SESSION_PRICE.test(text);
}

/**
 * Every amount in shekels the text names, as numbers: "1,200 ₪" is 1200 (a
 * comma groups thousands), "₪ 99.5" is 99.5. The service bot checks each one
 * against the catalog's prices.
 */
export function shekelAmounts(text: string): number[] {
  return [...text.matchAll(new RegExp(PRICE, "g"))].flatMap((match) => {
    const digits = /\d[\d,.]*/.exec(match[0])?.[0] ?? "";
    const amount = Number.parseFloat(digits.replace(/,/g, ""));
    return Number.isFinite(amount) ? [amount] : [];
  });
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
