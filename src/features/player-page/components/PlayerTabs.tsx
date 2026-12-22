"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { fadeMask, scrollEdges, type ScrollEdges } from "@/lib/utils/scroll-edges";
import { CARD_LINK_CLASS } from "./PlayerCard";
import { PLAYER_TABS, playerTabFrom, playerTabSearch, type PlayerTabKey } from "../lib/tabs";

const OpenTabContext = createContext<(tab: PlayerTabKey) => void>(() => {});

/**
 * The trainee page's tabs. A tab's content mounts the first time it is opened
 * and then stays, so its reads run only when someone looks and an unsaved
 * form survives a look at another tab. The open tab is kept in `?tab=`.
 */
export function PlayerTabs({
  initialTab,
  notices,
  panels,
}: {
  initialTab: PlayerTabKey;
  /** Shown under the tab row whichever tab is open. */
  notices?: ReactNode;
  panels: Readonly<Record<PlayerTabKey, ReactNode>>;
}) {
  const [active, setActive] = useState<PlayerTabKey>(initialTab);
  const [opened, setOpened] = useState<readonly PlayerTabKey[]>([initialTab]);
  const rowRef = useRef<HTMLDivElement>(null);

  const open = useCallback((tab: PlayerTabKey) => {
    setActive(tab);
    setOpened((prev) => (prev.includes(tab) ? prev : [...prev, tab]));
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", `${pathname}${playerTabSearch(search, tab)}`);
  }, []);

  /** From a link inside a card: the new tab starts at its top. */
  const openFromLink = useCallback(
    (tab: PlayerTabKey) => {
      open(tab);
      rowRef.current?.scrollIntoView({ block: "center" });
      rowRef.current?.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus({ preventScroll: true });
    },
    [open],
  );

  return (
    <OpenTabContext.Provider value={openFromLink}>
      <Tabs dir="rtl" value={active} onValueChange={(value) => open(playerTabFrom(value))} className="gap-4 lg:gap-5">
        <div ref={rowRef} className="min-w-0">
          <TabRow active={active} />
        </div>
        {notices}
        {PLAYER_TABS.filter((tab) => opened.includes(tab.key)).map((tab) => (
          <TabsContent key={tab.key} value={tab.key} forceMount className="min-w-0 data-[state=inactive]:hidden">
            {panels[tab.key]}
          </TabsContent>
        ))}
      </Tabs>
    </OpenTabContext.Provider>
  );
}

function TabRow({ active }: { active: PlayerTabKey }) {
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
        aria-label="אזורים בדף המתאמן"
        className="flex h-auto w-full justify-start gap-1 rounded-lg bg-transparent p-0"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {PLAYER_TABS.map((tab) => (
          <TabsTrigger
            key={tab.key}
            value={tab.key}
            data-tab={tab.key}
            className="h-11 rounded-lg px-3.5 font-bold text-muted-foreground hover:text-forest data-[state=active]:bg-forest data-[state=active]:text-brand-lime data-[state=active]:shadow-none lg:h-10"
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  );
}

/** Opens another tab from inside a card. */
export function OpenTabLink({ tab, className, children }: { tab: PlayerTabKey; className?: string; children: ReactNode }) {
  const open = useContext(OpenTabContext);
  return (
    <button type="button" onClick={() => open(tab)} className={cn(CARD_LINK_CLASS, className)}>
      {children}
    </button>
  );
}
