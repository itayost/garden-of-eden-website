"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { hubTabs } from "@/lib/navigation/dashboard-nav";
import { useTraineeNav } from "./trainee-nav-context";

/**
 * The tab row of a place that holds several pages (אימונים, התקדמות, למידה).
 * Each tab is its own page, so it is a row of links. Renders nothing outside
 * the trainee layout, outside a place, or when only one page is open.
 */
export function HubTabs({ className }: { className?: string }) {
  const pathname = usePathname();
  const nav = useTraineeNav();
  const tabs = nav ? hubTabs(pathname, nav.capabilities, nav.tier) : null;
  if (!tabs) return null;

  return (
    <nav
      aria-label="עמודים באזור"
      className={cn("flex gap-1 overflow-x-auto rounded-xl border border-forest/10 bg-white p-1", className)}
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "flex h-10 flex-1 shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-2.5 text-sm font-bold transition-colors",
            tab.active ? "bg-forest text-brand-lime" : "text-muted-foreground hover:text-forest",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
