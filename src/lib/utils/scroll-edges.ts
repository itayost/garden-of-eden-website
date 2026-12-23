export interface ScrollBox {
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
}

export interface ScrollEdges {
  /** Nothing hidden before the first item (the right edge in RTL). */
  atStart: boolean;
  /** Nothing hidden after the last item (the left edge in RTL). */
  atEnd: boolean;
}

/** One pixel of slack for fractional scroll positions on zoomed screens. */
const EDGE_SLACK_PX = 1;

/**
 * Which ends of a horizontal scroller are reached. In RTL browsers scrollLeft
 * starts at 0 and runs negative, in LTR it runs positive, so the distance from
 * the start is its absolute value either way.
 */
export function scrollEdges({ scrollLeft, clientWidth, scrollWidth }: ScrollBox): ScrollEdges {
  const fromStart = Math.abs(scrollLeft);
  return {
    atStart: fromStart <= EDGE_SLACK_PX,
    atEnd: fromStart + clientWidth >= scrollWidth - EDGE_SLACK_PX,
  };
}

/** Width of the fade that marks hidden items at either end of a row. */
const FADE_PX = 40;

/** A mask that fades only the ends that still hide items, so a reached end stays crisp. */
export function fadeMask(rtl: boolean, edges: ScrollEdges): string | undefined {
  if (edges.atStart && edges.atEnd) return undefined;
  const towardEnd = rtl ? "left" : "right";
  const startStop = edges.atStart ? "#000" : "transparent";
  const endStop = edges.atEnd ? "#000" : "transparent";
  return `linear-gradient(to ${towardEnd}, ${startStop} 0, #000 ${FADE_PX}px, #000 calc(100% - ${FADE_PX}px), ${endStop} 100%)`;
}
