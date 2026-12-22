/**
 * What the Meta pixel may see. Pure.
 *
 * The pixel runs only on the public selling pages that render <MetaPixel />.
 * It never runs where an address or a page carries something private: the
 * app, the staff screens, a Weekly report, an agreement, the card page or a
 * renewal link.
 */

/** The public pages that render the pixel. */
const PIXEL_PATHS: ReadonlySet<string> = new Set(["/", "/kiryat-ata", "/kadurglan360", "/join"]);

/** A Meta pixel (dataset) id, or null when the variable is unset or not one. */
export function pixelIdFrom(value: string | undefined): string | null {
  const id = value?.trim() ?? "";
  return /^\d{10,20}$/.test(id) ? id : null;
}

/** Whether a page address may be reported to Meta. A renewal link's token must not be. */
export function pixelAllowedAt(pathname: string, search: string): boolean {
  return PIXEL_PATHS.has(pathname) && !new URLSearchParams(search).has("renew");
}

/**
 * The pixel also reports the page the visitor came from. Another site is
 * fine; one of our own pages only when the pixel may run there too, so a
 * private link (a report, an agreement, a renewal) never leaves as a referrer.
 */
export function referrerAllowed(referrer: string, origin: string): boolean {
  if (referrer === "") return true;
  try {
    const from = new URL(referrer);
    return from.origin !== origin || pixelAllowedAt(from.pathname, from.search);
  } catch {
    return false;
  }
}

export type PixelEvent = "Contact" | "Lead";

/** The event a click on a link stands for, or null for any other link. */
export function clickEvent(href: string): PixelEvent | null {
  if (href.startsWith("tel:")) return "Contact";
  try {
    const { hostname } = new URL(href);
    if (hostname === "wa.me") return "Contact";
    if (hostname === "skool.com" || hostname === "www.skool.com") return "Lead";
    return null;
  } catch {
    return null;
  }
}
