"use client";

import { useEffect, useState } from "react";

const MINUTE_MS = 60_000;

/** The page's clock, moving on each minute while the page stays open. */
export function useClock(rendered: Date): Date {
  const [ticked, setTicked] = useState<Date | null>(null);
  useEffect(() => {
    const id = window.setInterval(() => setTicked(new Date()), MINUTE_MS);
    return () => window.clearInterval(id);
  }, []);
  return ticked && ticked > rendered ? ticked : rendered;
}
