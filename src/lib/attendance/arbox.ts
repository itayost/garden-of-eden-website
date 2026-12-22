/**
 * The Arbox entrances of many profiles over one date range: one Arbox read
 * for everyone, matched on the profile's Arbox user id.
 */
import "server-only";

import { fetchEntranceReport, type EntranceReportEntry } from "@/lib/arbox/reports";
import { groupBy } from "@/lib/utils/collections";
import { addDays } from "@/lib/utils/iso-date";
import type { ArboxEntrance } from "./types";

export interface ArboxEntrances {
  byProfile: Map<string, ArboxEntrance[]>;
  /** The Arbox read failed; each caller decides what that turns off. */
  failed: boolean;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

async function readEntrances(from: string, to: string, patient: boolean): Promise<readonly EntranceReportEntry[] | null> {
  try {
    return await fetchEntranceReport(from, to, { patient });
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
 * `patient` (a night job) waits out a busy Arbox first (fetchEntranceReport()).
 */
export async function loadArboxEntrances(
  profiles: readonly { id: string; arboxUserId: number | null }[],
  from: string,
  to: string,
  options: { patient?: boolean } = {},
): Promise<ArboxEntrances> {
  const linked = profiles.flatMap((p) => (p.arboxUserId === null ? [] : [{ id: p.id, arboxId: p.arboxUserId }]));
  if (linked.length === 0) return { byProfile: new Map(), failed: false };
  const entries = await readEntrances(from, to, options.patient ?? false);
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

/** Spans read from Arbox at the same time, so a long range never bursts the API. */
const SPANS_AT_ONCE = 3;

/**
 * Runs `readSpan` over [from, to] in spans of `spanDays`, SPANS_AT_ONCE at a
 * time, so no single read nears the report's silent page cap (ARBOX_MAX_PAGES).
 * Arbox refuses a range over 31 days (400), so a longer one must come through
 * here. Stops with null at the first span that answers null.
 */
async function readInSpans<T>(
  from: string,
  to: string,
  spanDays: number,
  readSpan: (from: string, to: string) => Promise<T | null>,
): Promise<T[] | null> {
  const starts: string[] = [];
  for (let start = from; start <= to; start = addDays(start, spanDays)) starts.push(start);
  let reads: readonly T[] = [];
  for (let i = 0; i < starts.length; i += SPANS_AT_ONCE) {
    const batch = await Promise.all(
      starts.slice(i, i + SPANS_AT_ONCE).map((start) => {
        const end = addDays(start, spanDays - 1);
        return readSpan(start, end < to ? end : to);
      }),
    );
    const done = batch.filter((read): read is Awaited<T> & T => read !== null);
    if (done.length < batch.length) return null;
    reads = reads.concat(done);
  }
  return [...reads];
}

/**
 * loadArboxEntrances() over a long range, read in spans. Any failed span fails
 * the whole read.
 */
export async function loadArboxEntrancesInSpans(
  profiles: readonly { id: string; arboxUserId: number | null }[],
  from: string,
  to: string,
  { spanDays = 7, patient = false }: { spanDays?: number; patient?: boolean } = {},
): Promise<ArboxEntrances> {
  const reads = await readInSpans(from, to, spanDays, async (start, end) => {
    const read = await loadArboxEntrances(profiles, start, end, { patient });
    return read.failed ? null : read;
  });
  if (reads === null) return { byProfile: new Map(), failed: true };
  // Spans are in date order, so each profile's entrances stay in date order.
  const matched = reads.flatMap((read) => [...read.byProfile].flatMap(([id, list]) => list.map((e) => ({ id, e }))));
  return {
    byProfile: new Map([...groupBy(matched, (m) => m.id)].map(([id, items]) => [id, items.map((item) => item.e)])),
    failed: false,
  };
}

/** Every Arbox member's entrances over a range, by Arbox user id; null when Arbox could not be read. */
export async function loadEntrancesByArboxUser(
  from: string,
  to: string,
  spanDays = 7,
): Promise<Record<string, ArboxEntrance[]> | null> {
  const reads = await readInSpans(from, to, spanDays, (start, end) => readEntrances(start, end, false));
  if (reads === null) return null;
  const valid = reads.flat().filter((entry) => entry.user_id !== null && ISO_DAY.test(entry.date));
  return Object.fromEntries(
    [...groupBy(valid, (entry) => String(entry.user_id))].map(([userId, entries]) => [
      userId,
      entries.map((entry) => ({ date: entry.date.slice(0, 10), className: entry.class_name })),
    ]),
  );
}
