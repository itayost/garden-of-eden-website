"use client";

import { useEffect } from "react";
import { loadPixel, trackPixel } from "../lib/fbq";
import { clickEvent, pixelAllowedAt, pixelIdFrom, referrerAllowed } from "../lib/pixel-rules";

/**
 * The Meta pixel of one public page: a page view, and an event for a click
 * on a WhatsApp, phone or Skool link. Renders nothing, and does nothing until
 * NEXT_PUBLIC_META_PIXEL_ID is set. Add it only to a page in PIXEL_PATHS.
 */
export function MetaPixel() {
  useEffect(() => {
    const pixelId = pixelIdFrom(process.env.NEXT_PUBLIC_META_PIXEL_ID);
    if (!pixelId) return;
    const { pathname, search, origin } = window.location;
    if (!pixelAllowedAt(pathname, search) || !referrerAllowed(document.referrer, origin)) return;

    loadPixel(pixelId);
    trackPixel("PageView");

    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      const name = link ? clickEvent(link.href) : null;
      if (name) trackPixel(name, { content_name: pathname });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
