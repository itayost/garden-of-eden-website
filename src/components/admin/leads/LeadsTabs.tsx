"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { preferredScrollBehavior } from "@/lib/utils/scroll-behavior";
import { scrollEdges, type ScrollEdges } from "@/lib/utils/scroll-edges";
import { LeadTabsManager } from "./LeadTabsManager";
import type { LeadTab } from "@/types/lead-tabs";

interface LeadsTabsProps {
  tabs: LeadTab[];
  activeSlug: string;
  counts?: Record<string, number>;
  canManage: boolean;
}

/** How far one arrow press moves the row, as a share of its visible width. */
const ARROW_STEP = 0.7;
/** Width of the fade that marks hidden tabs at either end of the row. */
const FADE_PX = 40;

const NO_OVERFLOW: ScrollEdges = { atStart: true, atEnd: true };

function isRtl(el: HTMLElement): boolean {
  return getComputedStyle(el).direction === "rtl";
}

/** Fades only the ends that still hide tabs, so a reached end stays crisp. */
function fadeMask(rtl: boolean, edges: ScrollEdges): string | undefined {
  if (edges.atStart && edges.atEnd) return undefined;
  const towardEnd = rtl ? "left" : "right";
  const startStop = edges.atStart ? "#000" : "transparent";
  const endStop = edges.atEnd ? "#000" : "transparent";
  return `linear-gradient(to ${towardEnd}, ${startStop} 0, #000 ${FADE_PX}px, #000 calc(100% - ${FADE_PX}px), ${endStop} 100%)`;
}

export function LeadsTabs({
  tabs,
  activeSlug,
  counts,
  canManage,
}: LeadsTabsProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [managerOpen, setManagerOpen] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<ScrollEdges>(NO_OVERFLOW);
  // The admin area is RTL; read once mounted in case that ever changes.
  const [rtl, setRtl] = useState(true);

  const buildHref = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", slug);
    params.delete("source"); // drop the legacy alias when the user picks a tab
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
    <>
      <div className="flex items-center gap-2">
        <div className="bg-muted text-muted-foreground flex min-w-0 flex-1 items-center gap-0.5 rounded-lg p-[3px]">
          {overflows && (
            <button
              type="button"
              onClick={() => scrollByStep("start")}
              disabled={edges.atStart}
              aria-label="טאבים קודמים"
              className="hidden size-8 shrink-0 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-background disabled:pointer-events-none disabled:opacity-30 sm:inline-flex"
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
                    "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-md border border-transparent px-3 text-sm font-medium whitespace-nowrap transition-colors sm:h-8",
                    active
                      ? "bg-background text-foreground shadow-sm"
                      : "text-foreground/80 hover:bg-background/60",
                  )}
                >
                  {tab.name}
                  {typeof count === "number" && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-xs leading-5 tabular-nums",
                        active
                          ? "bg-primary/10 text-primary"
                          : "bg-foreground/5 text-muted-foreground",
                      )}
                    >
                      {count}
                    </span>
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
              className="hidden size-8 shrink-0 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-background disabled:pointer-events-none disabled:opacity-30 sm:inline-flex"
            >
              <ChevronLeft className="size-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
          )}
        </div>

        {canManage && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setManagerOpen(true)}
            aria-label="ניהול טאבים"
            className="h-10 shrink-0 sm:h-8"
          >
            <Settings2 className="h-4 w-4" />
            <span className="hidden sm:inline">ניהול טאבים</span>
          </Button>
        )}
      </div>

      <LeadTabsManager
        open={managerOpen}
        onOpenChange={setManagerOpen}
        tabs={tabs}
      />
    </>
  );
}
