"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export interface LinkTab {
  href: string;
  label: string;
}

/** A page's tabs where each is a page of its own; the open one filled, as in `TabStrip`. */
export function LinkTabs({
  label,
  tabs,
  active,
  mayLeave,
  className,
}: {
  label: string;
  tabs: readonly LinkTab[];
  /** The open tab's `href`. */
  active: string;
  /** Asked before a tab is left; false keeps the page. */
  mayLeave?: () => boolean;
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn("flex w-full gap-1 overflow-x-auto rounded-xl border border-forest/10 bg-card p-1 lg:w-fit", className)}
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === active ? "page" : undefined}
          onClick={(event) => {
            if (mayLeave && !mayLeave()) event.preventDefault();
          }}
          className={cn(
            "flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-3.5 text-sm font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring lg:h-10 lg:flex-none",
            tab.href === active ? "bg-forest text-brand-lime" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
