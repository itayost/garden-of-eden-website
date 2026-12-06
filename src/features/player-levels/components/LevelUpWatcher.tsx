"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useViewAs } from "@/features/view-as/components/ViewAsContext";
import { readSeenLevel, writeSeenLevel } from "../lib/seen-level";

/**
 * Celebrates a new level once on this device: the Trainee's last level seen is kept in
 * localStorage, and a first visit only records it. A staff member viewing as
 * the Trainee neither sees the toast nor records anything.
 */
export function LevelUpWatcher({ traineeId, level, tier }: { traineeId: string; level: number; tier: string }) {
  const { viewing } = useViewAs();

  useEffect(() => {
    if (viewing || !Number.isInteger(level) || level < 1) return;
    const seen = readSeenLevel(traineeId);
    writeSeenLevel(traineeId, level);
    if (seen === null || level <= seen) return;
    toast.success(
      <div className="flex flex-col gap-0.5">
        <p className="font-bold">עלית לרמה {level}</p>
        <p className="text-sm text-muted-foreground">{tier}. ככה ממשיכים.</p>
      </div>,
      { duration: 6000 },
    );
  }, [viewing, traineeId, level, tier]);

  return null;
}
