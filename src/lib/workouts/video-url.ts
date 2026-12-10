/**
 * A video link on an exercise (online track, stage 3): only YouTube and
 * Vimeo, over https, so the button on the workout page always opens a known
 * player and never an arbitrary site. Pure.
 */

const VIDEO_URL_MAX = 500;

const VIDEO_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "vimeo.com",
  "www.vimeo.com",
  "player.vimeo.com",
]);

/** Why a typed link cannot be saved, or null. An empty link is allowed (no video). */
export function videoUrlProblem(value: string): string | null {
  const text = value.trim();
  if (text === "") return null;
  if (text.length > VIDEO_URL_MAX) return "הקישור ארוך מדי";
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return "קישור לא תקין";
  }
  // https on the bare host: no other scheme, no port, no credentials before it.
  if (!url.href.startsWith(`https://${url.hostname}/`)) return "קישור לא תקין";
  return VIDEO_HOSTS.has(url.hostname.toLowerCase()) ? null : "רק קישור של YouTube או Vimeo";
}
