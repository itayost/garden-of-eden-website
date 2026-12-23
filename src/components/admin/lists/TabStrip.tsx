"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fadeMask, scrollEdges, type ScrollEdges } from "@/lib/utils/scroll-edges";

export interface StripTab {
  readonly key: string;
  readonly label: string;
  /** How many the tab holds; left out while unknown. */
  readonly count?: number | null;
}

/**
 * A page's tab row, inside Radix `Tabs`: the open tab filled, and a row too
 * long for the screen scrolls, fading at the end that hides more.
 */
export function TabStrip({ label, tabs, active }: { label: string; tabs: readonly StripTab[]; active: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<ScrollEdges>({ atStart: true, atEnd: true });

  const readEdges = useCallback(() => {
    if (scrollerRef.current) setEdges(scrollEdges(scrollerRef.current));
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(readEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [readEdges]);

  // Bring the open tab into the row, moving only the row and not the page.
  useEffect(() => {
    const el = scrollerRef.current;
    const tab = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!el || !tab) return;
    const row = el.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    el.scrollBy({ left: box.left + box.width / 2 - (row.left + row.width / 2), behavior: "auto" });
  }, [active]);

  const mask = fadeMask(true, edges);
  return (
    <div className="w-fit max-w-full rounded-xl border border-forest/10 bg-card p-1">
      <TabsList
        ref={scrollerRef}
        onScroll={readEdges}
        aria-label={label}
        className="flex h-auto w-full justify-start gap-1 rounded-lg bg-transparent p-0"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.key}
            value={tab.key}
            data-tab={tab.key}
            className="h-11 rounded-lg px-3.5 font-bold text-muted-foreground hover:text-forest data-[state=active]:bg-forest data-[state=active]:text-brand-lime data-[state=active]:shadow-none lg:h-10"
          >
            {tab.label}
            {typeof tab.count === "number" && <span className="text-[13px] tabular-nums">{tab.count}</span>}
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  );
}
