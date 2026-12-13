"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { inboxVersionAction } from "../lib/actions/version";

/**
 * Asks every `seconds`, while the tab is visible, whether any conversation
 * changed since `version` (what this page was rendered from), and re-reads
 * the page only when one did.
 */
export function AutoRefresh({ seconds, version }: { seconds: number; version: string }) {
  const router = useRouter();
  const seen = useRef(version);
  useEffect(() => {
    seen.current = version;
  }, [version]);
  useEffect(() => {
    const id = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const latest = await inboxVersionAction();
      if (latest === null || latest === seen.current) return;
      seen.current = latest;
      router.refresh();
    }, seconds * 1000);
    return () => window.clearInterval(id);
  }, [router, seconds]);
  return null;
}
