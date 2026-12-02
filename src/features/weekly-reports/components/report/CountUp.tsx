"use client";

import { useEffect, useRef } from "react";
import { useActiveCard } from "./StoryDeck";

const DURATION_MS = 800;

/**
 * A number that counts up from zero when its card comes up. The page renders
 * the number itself, so it reads right before the script runs and with
 * reduced motion; the count only rewrites the text while it runs.
 */
export function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const active = useActiveCard();
  const ref = useRef<HTMLSpanElement>(null);
  const final = value.toFixed(decimals);

  useEffect(() => {
    const node = ref.current;
    if (!node || !active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION_MS);
      node.textContent = (value * (1 - (1 - progress) ** 3)).toFixed(decimals);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    node.textContent = (0).toFixed(decimals);
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      node.textContent = final;
    };
  }, [active, value, decimals, final]);

  return <span ref={ref}>{final}</span>;
}
