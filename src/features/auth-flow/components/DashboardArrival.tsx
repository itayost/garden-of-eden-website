"use client";

import { useEffect, useRef, useState } from "react";
import { clearedArrivalCookie } from "../lib/flow";
import styles from "./dashboard-arrival.module.css";

const PARTS = {
  topBar: "[data-app-top-bar]",
  sidebar: '[data-slot="sidebar-container"]',
  bottomNav: "[data-bottom-nav]",
  items: "#main-content > :first-child > *",
};

/** At most this many page sections come in one by one; the rest come with the last. */
const STAGGERED_ITEMS = 8;

/**
 * The end of the sign-in flow, inside the trainee area. Rendered only when
 * the sign-in stage set the arrival cookie: its first frame matches the
 * stage's last one, then the top bar, menu and page sections come in.
 * GSAP is loaded here only for this one visit.
 */
export function DashboardArrival() {
  const [done, setDone] = useState(false);
  const logoRef = useRef<HTMLDivElement>(null);
  const revertRef = useRef<(() => void) | null>(null);

  // Once the hiding rule is gone, drop the animation's inline styles: a
  // leftover transform would change how fixed elements inside the page sit.
  useEffect(() => {
    if (done) revertRef.current?.();
  }, [done]);

  useEffect(() => {
    document.cookie = clearedArrivalCookie();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDone(true);
      return;
    }

    let cancelled = false;
    void import("gsap")
      .then(({ gsap }) => {
        if (cancelled) return;
        const ctx = gsap.context(() => {
          const items = Array.from(document.querySelectorAll<HTMLElement>(PARTS.items));
          const first = items.slice(0, STAGGERED_ITEMS);
          const rest = items.slice(STAGGERED_ITEMS);
          const ease = "power3.out";
          const tl = gsap.timeline({ onComplete: () => setDone(true) });
          tl.to(logoRef.current, { autoAlpha: 0, scale: 0.86, duration: 0.28, ease: "power2.in" }, 0);
          tl.fromTo(PARTS.topBar, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.42, ease }, 0.12);
          tl.fromTo(PARTS.sidebar, { autoAlpha: 0, x: 14 }, { autoAlpha: 1, x: 0, duration: 0.45, ease }, 0.16);
          tl.fromTo(PARTS.bottomNav, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.42, ease }, 0.2);
          if (first.length) {
            tl.fromTo(first, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.06, ease }, 0.22);
          }
          if (rest.length) {
            tl.fromTo(rest, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.45, ease }, ">-0.3");
          }
        });
        revertRef.current = () => ctx.revert();
      })
      .catch((error: unknown) => {
        console.error("Arrival animation failed to load:", error);
        setDone(true);
      });

    return () => {
      cancelled = true;
      revertRef.current?.();
    };
  }, []);

  if (done) return null;
  return (
    <div className={`${styles.overlay} ${styles.pending}`} aria-hidden="true">
      <div ref={logoRef} className={styles.logo} />
    </div>
  );
}
