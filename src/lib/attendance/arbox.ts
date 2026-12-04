/**
 * The Arbox entrances of many profiles over one date range: one Arbox read
 * for everyone, matched on the profile's Arbox user id.
 */
import "server-only";

import { fetchEntranceReport, type EntranceReportEntry } from "@/lib/arbox/reports";
import { groupBy } from "@/lib/utils/collections";
import type { ArboxEntrance } from "./types";

export interface ArboxEntrances {
  byProfile: Map<string, ArboxEntrance[]>;
  /** The Arbox read failed; each caller decides what that turns off. */
  failed: boolean;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

async function readEntrances(from: string, to: string): Promise<readonly EntranceReportEntry[] | null> {
  try {
    return await fetchEntranceReport(from, to);
  } catch (error) {
    console.error(
      "[attendance] Arbox entrance report failed:",
      error instanceof Error ? error.message : String(error),
    );
    return null;
  }
}

/**
 * The Arbox entrances of these profiles from `from` to `to`, by profile, in
 * date order. No read when no profile is linked to Arbox. A failed read (no
 * ARBOX_API_KEY, Arbox down) is logged and reported as `failed`, never thrown.
 */
export async function loadArboxEntrances(
  profiles: readonly { id: string; arboxUserId: number | null }[],
  from: string,
  to: string,
): Promise<ArboxEntrances> {
  const linked = profiles.flatMap((p) => (p.arboxUserId === null ? [] : [{ id: p.id, arboxId: p.arboxUserId }]));
  if (linked.length === 0) return { byProfile: new Map(), failed: false };
  const entries = await readEntrances(from, to);
  if (entries === null) return { byProfile: new Map(), failed: true };

  const profilesByArboxId = groupBy(linked, (p) => String(p.arboxId));
  const matched = entries.flatMap((entry) => {
    if (entry.user_id === null || !ISO_DAY.test(entry.date)) return [];
    const date = entry.date.slice(0, 10);
    if (date < from || date > to) return [];
    const owners = profilesByArboxId.get(String(entry.user_id)) ?? [];
    return owners.map((owner) => ({ profileId: owner.id, entrance: { date, className: entry.class_name } }));
  });
  return {
    byProfile: new Map(
      [...groupBy(matched, (m) => m.profileId)].map(([profileId, items]) => [
        profileId,
        items.map((item) => item.entrance).sort((a, b) => a.date.localeCompare(b.date)),
      ]),
    ),
    failed: false,
  };
}
