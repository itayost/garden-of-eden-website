"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { TabStrip } from "@/components/admin/lists/TabStrip";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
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
          <TabStrip label="אזורים בדף המתאמן" tabs={PLAYER_TABS} active={active} />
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

/** Opens another tab from inside a card. */
export function OpenTabLink({ tab, className, children }: { tab: PlayerTabKey; className?: string; children: ReactNode }) {
  const open = useContext(OpenTabContext);
  return (
    <button type="button" onClick={() => open(tab)} className={cn(CARD_LINK_CLASS, className)}>
      {children}
    </button>
  );
}
