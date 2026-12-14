/** Page parameters an ad adds that Skool should see too. */
const CARRIED_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"] as const;

/**
 * The Skool signup link for one button of the כדורגלן 360 page: the ad's
 * campaign parameters from the page address are carried over, a visit with
 * no utm_source is marked "landing", and the button's name is appended to
 * utm_content, so Skool's numbers show which ad and which button sent a
 * family. `search` is the page's query string, with or without the "?".
 */
export function skoolLink(base: string, search: string, button: string): string {
  let url: URL;
  try {
    url = new URL(base);
  } catch {
    return base;
  }
  const page = new URLSearchParams(search);
  for (const key of CARRIED_PARAMS) {
    const value = page.get(key);
    if (value) url.searchParams.set(key, value);
  }
  if (!url.searchParams.get("utm_source")) url.searchParams.set("utm_source", "landing");
  const content = url.searchParams.get("utm_content");
  url.searchParams.set("utm_content", content ? `${content}_${button}` : button);
  return url.toString();
}
