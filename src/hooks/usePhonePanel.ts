"use client";

import { useEffect, useRef } from "react";

const onPhone = () => !window.matchMedia("(min-width: 1024px)").matches;

/**
 * On a phone an open record takes the list's place, so each newly opened one
 * starts at its top, and closing it comes back to its row in the list.
 * Returns the ref of the panel; `rowId` gives a row's DOM id.
 */
export function usePhonePanel(openId: string | null, rowId: (id: string) => string) {
  const panel = useRef<HTMLDivElement>(null);
  const lastOpen = useRef(openId);
  useEffect(() => {
    const before = lastOpen.current;
    lastOpen.current = openId;
    if (before === openId || !onPhone()) return;
    if (openId) panel.current?.scrollIntoView({ block: "start" });
    else if (before) document.getElementById(rowId(before))?.scrollIntoView({ block: "center" });
  }, [openId, rowId]);
  return panel;
}
