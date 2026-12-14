"use client";

import { useEffect, useState } from "react";
import { KADURGLAN360 } from "../../../../content/kadurglan360";
import { SkoolCta } from "./SkoolCta";
import { FINAL_ID, HERO_ID } from "../lib/section-ids";
import styles from "./kadurglan360.module.css";

/**
 * The phone's bottom signup bar. It slides in once the hero has scrolled
 * away and hides again while the closing section, which has its own button,
 * is on screen. Hidden from 760px up by the stylesheet.
 */
export function StickyCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hero = document.getElementById(HERO_ID);
    const final = document.getElementById(FINAL_ID);
    if (!hero || !final || !("IntersectionObserver" in window)) return;
    let seen = { hero: true, final: false };
    const observer = new IntersectionObserver((entries) => {
      seen = entries.reduce(
        (acc, e) => (e.target === hero ? { ...acc, hero: e.isIntersecting } : { ...acc, final: e.isIntersecting }),
        seen,
      );
      setShow(!seen.hero && !seen.final);
    });
    observer.observe(hero);
    observer.observe(final);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={show ? `${styles.stickyCta} ${styles.show}` : styles.stickyCta}>
      <SkoolCta button="sticky">{KADURGLAN360.trialCta}</SkoolCta>
      <small>{KADURGLAN360.stickyNote}</small>
    </div>
  );
}
