"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { preferredScrollBehavior } from "@/lib/utils/scroll-behavior";
import { fadeMask, scrollEdges, type ScrollEdges } from "@/lib/utils/scroll-edges";
import type { LeadTab } from "@/types/lead-tabs";

interface LeadsTabsProps {
  tabs: LeadTab[];
  activeSlug: string;
  counts?: Record<string, number>;
  /** Opens the tabs manager; left out for whoever may not. */
  onManage?: () => void;
}

/** How far one arrow press moves the row, as a share of its visible width. */
const ARROW_STEP = 0.7;

const NO_OVERFLOW: ScrollEdges = { atStart: true, atEnd: true };

function isRtl(el: HTMLElement): boolean {
  return getComputedStyle(el).direction === "rtl";
}

export function LeadsTabs({
  tabs,
  activeSlug,
  counts,
  onManage,
}: LeadsTabsProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<ScrollEdges>(NO_OVERFLOW);
  // The admin area is RTL; read once mounted in case that ever changes.
  const [rtl, setRtl] = useState(true);

  const buildHref = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", slug);
    params.delete("source"); // drop the legacy alias when the user picks a tab
    params.delete("lead"); // the open lead belongs to the tab it was opened in
    return `${pathname}?${params.toString()}`;
  };

  const readEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const next = scrollEdges(el);
    setEdges((prev) =>
      prev.atStart === next.atStart && prev.atEnd === next.atEnd ? prev : next,
    );
  }, []);

  // Re-read the edges whenever the row or its tabs change size.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setRtl(isRtl(el));
    readEdges();
    const observer = new ResizeObserver(readEdges);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [readEdges, tabs]);

  // Bring the active tab to the middle of the row, moving only the row
  // itself (scrollIntoView could also scroll the page).
  useEffect(() => {
    const el = scrollerRef.current;
    const active = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!el || !active) return;
    const row = el.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    const offset = tab.left + tab.width / 2 - (row.left + row.width / 2);
    el.scrollBy({ left: offset, behavior: "auto" });
  }, [activeSlug]);

  const scrollByStep = (toward: "start" | "end") => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = el.clientWidth * ARROW_STEP;
    // Toward the end is leftward in RTL and rightward in LTR.
    const endSign = rtl ? -1 : 1;
    const sign = toward === "end" ? endSign : -endSign;
    el.scrollBy({ left: sign * step, behavior: preferredScrollBehavior() });
  };

  const overflows = !(edges.atStart && edges.atEnd);
  const mask = fadeMask(rtl, edges);

  return (
      <div className="flex min-w-0 items-center gap-2 max-lg:w-full">
        <div className="flex min-w-0 flex-1 items-center gap-0.5 rounded-2xl border border-forest/10 bg-card p-1">
          {overflows && (
            <button
              type="button"
              onClick={() => scrollByStep("start")}
              disabled={edges.atStart}
              aria-label="טאבים קודמים"
              className="hidden size-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-chip disabled:pointer-events-none disabled:opacity-30 sm:inline-flex"
            >
              {/* The start of an RTL row is on the right. */}
              <ChevronRight className="size-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
          )}

          <div
            ref={scrollerRef}
            onScroll={readEdges}
            role="tablist"
            aria-label="סוג ליד"
            className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] sm:[scrollbar-color:var(--color-border)_transparent] sm:[scrollbar-width:thin]"
            style={{
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          >
            {tabs.map((tab) => {
              const active = tab.slug === activeSlug;
              const count = counts?.[tab.slug];
              return (
                <Link
                  key={tab.id}
                  href={buildHref(tab.slug)}
                  scroll={false}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:h-10",
                    active
                      ? "bg-forest font-bold text-brand-lime"
                      : "text-muted-foreground hover:bg-chip/60",
                  )}
                >
                  {tab.name}
                  {typeof count === "number" && (
                    <span className="text-[13px] tabular-nums">{count}</span>
                  )}
                </Link>
              );
            })}
          </div>

          {overflows && (
            <button
              type="button"
              onClick={() => scrollByStep("end")}
              disabled={edges.atEnd}
              aria-label="טאבים הבאים"
              className="hidden size-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-chip disabled:pointer-events-none disabled:opacity-30 sm:inline-flex"
            >
              <ChevronLeft className="size-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
          )}
        </div>

        {onManage && (
          <Button variant="ghost" onClick={onManage} className="hidden h-10 shrink-0 rounded-xl font-bold lg:inline-flex">
            <SlidersHorizontal aria-hidden="true" />
            ניהול טאבים
          </Button>
        )}
      </div>
  );
}
