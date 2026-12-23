/** Which entry of a page is open, and where it stands in the whole list. */
export interface OpenEntry {
  /** Place on the page; -1 when the page is empty. */
  index: number;
  /** Someone asked for it. On a phone the list shows until someone does. */
  asked: boolean;
  /** "7 מתוך 412": 1 for the first of the whole list. */
  place: number;
}

/**
 * `form` is an id, or "first" / "last" after stepping over a page's edge. While
 * that page is on its way the page before is still on screen, so its last (or
 * first) entry stays open and nothing jumps.
 */
export function openEntry(
  ids: readonly string[],
  form: string | null,
  page: { number: number; size: number; loading: boolean },
): OpenEntry {
  const last = ids.length - 1;
  const start = (page.number - 1) * page.size;
  if (form === "first" || form === "last") {
    const first = (form === "first") !== page.loading;
    if (page.loading) return { index: first ? 0 : last, asked: true, place: first ? start + page.size + 1 : start };
    return { index: first ? Math.min(0, last) : last, asked: true, place: start + (first ? 1 : last + 1) };
  }
  const found = form === null ? -1 : ids.indexOf(form);
  const index = found >= 0 ? found : Math.min(0, last);
  return { index, asked: found >= 0, place: start + index + 1 };
}
