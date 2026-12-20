"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export interface BottomNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** If true, exact path match is required for active state */
  exact?: boolean;
  /** Other paths (and their children) that light this item. */
  activeOn?: string[];
}

interface BottomNavProps {
  items: BottomNavItem[];
  /** Optional trailing element (e.g. a "More" button) */
  trailing?: React.ReactNode;
  className?: string;
}

export function BottomNav({ items, trailing, className }: BottomNavProps) {
  const pathname = usePathname();

  const isUnder = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const isActive = (item: BottomNavItem) => {
    if (item.exact) return pathname === item.href;
    return isUnder(item.href) || (item.activeOn ?? []).some(isUnder);
  };

  return (
    <nav
      aria-label="ניווט תחתון"
      data-bottom-nav=""
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 md:hidden",
        "bg-background/80 backdrop-blur-lg border-t",
        "pb-safe",
        className
      )}
    >
      <div className="flex items-center justify-around h-16">
        {items.map((item) => {
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            >
              {/* Gold dot anchors the active tab at a glance. */}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 h-1 w-1 rounded-full bg-gold"
                />
              )}
              <item.icon className={cn("h-5 w-5", active && "text-primary")} />
              <span className="text-[10px] font-medium leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
        {trailing}
      </div>
    </nav>
  );
}
