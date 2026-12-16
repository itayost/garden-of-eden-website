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
