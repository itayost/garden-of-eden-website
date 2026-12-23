"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const SLOT_ID = "top-bar-actions";

const emptySubscribe = () => () => {};

/** Where a page's buttons land in the staff top bar, beside the user menu. */
export function TopBarActionsSlot() {
  return <div id={SLOT_ID} className="flex items-center gap-2 empty:hidden" />;
}

/**
 * A page's buttons, drawn in the top bar beside the page's title: the one
 * lime action last, and on a phone only that one. They appear once the page
 * runs in the browser; the bar's height is fixed, so nothing moves.
 */
export function TopBarActions({ children }: { children: React.ReactNode }) {
  const slot = useSyncExternalStore(
    emptySubscribe,
    () => document.getElementById(SLOT_ID),
    () => null,
  );
  return slot && createPortal(children, slot);
}

/** The shape of a button in the top bar. */
export const TOP_BAR_BUTTON_CLASS = "h-10 rounded-xl font-bold";

/** A second-rank button of the bar: on a computer only. */
export const TOP_BAR_WIDE_CLASS = cn(TOP_BAR_BUTTON_CLASS, "hidden lg:inline-flex");
