"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AccessTier } from "@/lib/access/course-access";
import type { NavCapabilities } from "@/lib/navigation/types";

type TraineeNav = { tier: AccessTier; capabilities: NavCapabilities };

const TraineeNavContext = createContext<TraineeNav | null>(null);

/** What the layout already worked out for the menu, shared with the tab rows inside the pages. */
export function TraineeNavProvider({ value, children }: { value: TraineeNav; children: ReactNode }) {
  return <TraineeNavContext.Provider value={value}>{children}</TraineeNavContext.Provider>;
}

export function useTraineeNav(): TraineeNav | null {
  return useContext(TraineeNavContext);
}
