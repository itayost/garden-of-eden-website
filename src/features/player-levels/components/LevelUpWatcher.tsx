"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { readSeenLevel, writeSeenLevel } from "../lib/seen-level";

/**
 * Celebrates a new level once on this device: the last level seen is kept in
 * localStorage, and a first visit only records it.
 */
export function LevelUpWatcher({ level, tier }: { level: number; tier: string }) {
  useEffect(() => {
    const seen = readSeenLevel();
    writeSeenLevel(level);
    if (seen === null || level <= seen) return;
    toast.success(
      <div className="flex flex-col gap-0.5">
        <p className="font-bold">עלית לרמה {level}</p>
        <p className="text-sm text-muted-foreground">{tier}. ככה ממשיכים.</p>
      </div>,
      { duration: 6000 },
    );
  }, [level, tier]);

  return null;
}
