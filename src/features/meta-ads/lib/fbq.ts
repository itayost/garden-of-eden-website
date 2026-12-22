/** Meta's browser pixel, as this site uses it: loaded by hand, reporting only what we call. */

interface Fbq {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
  disablePushState: boolean;
}

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const SCRIPT_URL = "https://connect.facebook.net/en_US/fbevents.js";

/**
 * Loads the pixel once per page load. Two of Meta's defaults are off:
 * autoConfig, which reads buttons and page details by itself, and the page
 * view it sends on every client-side navigation, which would report the app's
 * screens after a visitor signs in from a landing page.
 */
export function loadPixel(pixelId: string): void {
  if (window.fbq) return;
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.disablePushState = true;
  window.fbq = fbq;
  window._fbq = fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = SCRIPT_URL;
  document.head.appendChild(script);

  fbq("set", "autoConfig", false, pixelId);
  fbq("init", pixelId);
}

/** Reports one standard event; does nothing where the pixel was not loaded. */
export function trackPixel(event: string, params?: Record<string, unknown>): void {
  window.fbq?.("track", event, params);
}
