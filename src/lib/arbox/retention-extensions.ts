import {
  entryIdentity,
  getCategoryForMembershipType,
  type RetentionEntry,
  type RetentionReportData,
} from "./retention";
import { LIVE_ARBOX_STATUSES } from "./purchase-rows";

/**
 * Extended memberships on a stored retention report.
 *
 * Arbox's expiring reports list only what ends inside the report month. When
 * staff extend a membership past the month, Arbox stops returning it for that
 * month, and the merge keeps the stored row as if the member had ended on the
 * old day. This step finds those rows in Arbox's current memberships and cards
 * and shows the new end date on the row (owner's choice, 2026-11-29: the row
 * stays in the month, with its note and calls).
 *
 * The same membership is told from a renewal by its start: an extended
 * membership started on or before the old end day, while a renewal is a new
 * purchase that starts after it. The cards report carries no membership id,
 * so the start day is the one key both reports share.
 */

/** A row of Arbox's activeMembershipsReport or sessionsReport. */
export interface CurrentArboxMembership {
  readonly user_id?: string | number | null;
  readonly membership_type_name?: string | null;
  readonly start_date?: string | null;
  readonly end_date?: string | null;
  readonly status?: string | null;
}

const CATEGORIES = ["monthly", "pro", "training_card"] as const;

function day(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = value.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

function userIdOf(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * The later end day Arbox now gives this entry's membership, or null when
 * there is none (ended for real, renewed as a new purchase, or unknown).
 */
export function extendedEndDate(
  entry: RetentionEntry,
  category: keyof RetentionReportData,
  current: readonly CurrentArboxMembership[],
): string | null {
  if (entry.user_id == null) return null;
  const storedEnd = day(entry.end_date);
  if (!storedEnd) return null;

  let latest: string | null = null;
  for (const row of current) {
    if (userIdOf(row.user_id) !== entry.user_id) continue;
    if (row.status && !LIVE_ARBOX_STATUSES.has(row.status)) continue;
    if (getCategoryForMembershipType(row.membership_type_name ?? null) !== category) continue;
    const start = day(row.start_date);
    const end = day(row.end_date);
    if (!start || !end) continue;
    if (start > storedEnd) continue; // a renewal, not this membership
    if (end <= storedEnd) continue;
    if (latest === null || end > latest) latest = end;
  }
  return latest;
}

/**
 * Moves the end date of every row the fresh pull did not return (so the merge
 * kept it from the stored snapshot) to the later day Arbox now has for the
 * same membership. Rows the fresh pull returned are already current.
 */
export function applyArboxExtensions(
  merged: RetentionReportData,
  fresh: RetentionReportData,
  current: readonly CurrentArboxMembership[],
): RetentionReportData {
  const freshIds = new Set<string>();
  for (const category of CATEGORIES) {
    for (const entry of fresh[category] ?? []) freshIds.add(entryIdentity(entry));
  }

  const extend = (category: keyof RetentionReportData): readonly RetentionEntry[] =>
    (merged[category] ?? [])
      .map((entry) => {
        if (freshIds.has(entryIdentity(entry))) return entry;
        const end = extendedEndDate(entry, category, current);
        return end ? { ...entry, end_date: end } : entry;
      })
      .sort((a, b) => b.end_date.localeCompare(a.end_date));

  return {
    monthly: extend("monthly"),
    pro: extend("pro"),
    training_card: extend("training_card"),
  };
}
