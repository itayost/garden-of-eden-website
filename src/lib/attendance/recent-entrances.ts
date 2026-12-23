import "server-only";

import { unstable_cache } from "next/cache";
import { addDays } from "@/lib/utils/iso-date";
import { loadEntrancesByArboxUser } from "./arbox";
import { RECENT_WINDOW_DAYS } from "./recent";
import type { ArboxEntrance } from "./types";

const CACHE_KEY = "arbox-recent-entrances";

/**
 * Arbox has no read for one member, so a trainee page would read the whole
 * gym's entrances on every visit. One read is kept for everyone, fifteen
 * minutes per Israel day; a failed one throws, so it is never kept.
 */
const cachedEntrances = unstable_cache(
  async (today: string) => {
    const byUser = await loadEntrancesByArboxUser(addDays(today, -(RECENT_WINDOW_DAYS - 1)), today);
    if (byUser === null) throw new Error("Arbox entrances could not be read");
    return byUser;
  },
  [CACHE_KEY],
  { revalidate: 900, tags: [CACHE_KEY] },
);

/** One Arbox member's entrances in the last RECENT_WINDOW_DAYS; null when Arbox could not be read. */
export async function loadRecentEntrances(arboxUserId: number, today: string): Promise<ArboxEntrance[] | null> {
  try {
    return (await cachedEntrances(today))[String(arboxUserId)] ?? [];
  } catch (error) {
    console.error("[attendance] recent entrances unavailable:", error instanceof Error ? error.message : error);
    return null;
  }
}
