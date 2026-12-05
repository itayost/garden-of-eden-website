import "server-only";

import { unstable_cache } from "next/cache";
import { ENDING_SOON_TAG } from "@/features/finance/lib/cache-tags";
import { loadAllEndingRetention } from "@/lib/retention/ending-soon-load";
import { readInChunks } from "@/lib/supabase/in-chunks";
import { addDays, shortDate } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { BranchSignal, BranchSignalKey, SignalEntry } from "../rules/branch-signals";
import { rowsOrThrow, sinceIsraelDay, type Db } from "./db";

/**
 * Branch signals read off orders, agreements, freezes and the ending-soon
 * list. branchIds null means every branch (an admin).
 */

/** An agreement is asked about once the sale is this many days old. */
const AGREEMENT_GRACE_DAYS = 2;
/** Agreements older than this are left to the orders page. */
const AGREEMENT_WINDOW_DAYS = 60;
/** A payment link is asked about once it waits this many days. */
const LINK_GRACE_DAYS = 3;
/** An open-ended Freeze is asked about after this many days. */
const LONG_FREEZE_DAYS = 21;

/** The sale's Israel day is more than `days` days before today. */
const olderThan = (createdAt: string, today: string, days: number) => israelDateStr(createdAt) < addDays(today, -days);

const userHref = (profileId: string | null, fallback: string) => (profileId ? `/admin/users/${profileId}` : fallback);

function grouped(key: BranchSignalKey, rows: readonly { branchId: string; entry: SignalEntry }[]): BranchSignal[] {
  const byBranch = new Map<string, SignalEntry[]>();
  for (const { branchId, entry } of rows) byBranch.set(branchId, [...(byBranch.get(branchId) ?? []), entry]);
  return [...byBranch].map(([branchId, entries]) => ({ key, branchId, entries }));
}

/** Staff sales (paid) whose parent has not signed the agreement yet. */
export async function unsignedAgreements(db: Db, branchIds: readonly string[] | null, today: string): Promise<BranchSignal[]> {
  let query = db
    .from("enrollment_agreements")
    .select("id, child_name, plan_name, profile_id, created_at, orders!inner(branch_id, status)")
    .is("signed_at", null)
    .eq("orders.status", "paid")
    .gte("created_at", sinceIsraelDay(addDays(today, -AGREEMENT_WINDOW_DAYS)))
    .lt("created_at", `${addDays(today, -(AGREEMENT_GRACE_DAYS - 1))}T00:00:00Z`)
    .order("created_at")
    .limit(500);
  if (branchIds !== null) query = query.in("orders.branch_id", [...branchIds]);
  const rows = await query.then((r) =>
    rowsOrThrow<{
      id: string;
      child_name: string;
      plan_name: string;
      profile_id: string | null;
      created_at: string;
      orders: { branch_id: string; status: string };
    }>(r, "agreements"),
  );
  return grouped(
    "unsigned_agreements",
    rows.filter((r) => olderThan(r.created_at, today, AGREEMENT_GRACE_DAYS)).map((r) => ({
      branchId: r.orders.branch_id,
      entry: {
        id: r.id,
        label: r.child_name,
        detail: `${r.plan_name}, נמכר ב-${shortDate(israelDateStr(r.created_at))}`,
        href: userHref(r.profile_id, "/admin/orders"),
        date: israelDateStr(r.created_at),
      },
    })),
  );
}

/** Payment links sent to parents and not paid after a few days. */
export async function openPaymentLinks(db: Db, branchIds: readonly string[] | null, today: string): Promise<BranchSignal[]> {
  let query = db
    .from("orders")
    .select("id, child_name, amount_ils, profile_id, branch_id, created_at")
    .eq("status", "pending")
    .not("payment_link_by", "is", null)
    .lt("created_at", `${addDays(today, -(LINK_GRACE_DAYS - 1))}T00:00:00Z`)
    .order("created_at")
    .limit(500);
  if (branchIds !== null) query = query.in("branch_id", [...branchIds]);
  const rows = await query.then((r) =>
    rowsOrThrow<{
      id: string;
      child_name: string;
      amount_ils: number;
      profile_id: string | null;
      branch_id: string;
      created_at: string;
    }>(r, "payment links"),
  );
  return grouped(
    "open_payment_links",
    rows.filter((r) => olderThan(r.created_at, today, LINK_GRACE_DAYS)).map((r) => ({
      branchId: r.branch_id,
      entry: {
        id: r.id,
        label: r.child_name,
        detail: `${r.amount_ils} ₪, נשלח ב-${shortDate(israelDateStr(r.created_at))}`,
        href: userHref(r.profile_id, "/admin/orders"),
        date: israelDateStr(r.created_at),
      },
    })),
  );
}

/** Medical Freezes with no end day that run for weeks: they hold every Plan behind them. */
export async function longFreezes(db: Db, branchIds: readonly string[] | null, today: string): Promise<BranchSignal[]> {
  let query = db
    .from("plan_freezes")
    .select("id, starts_on, trainee_plans!inner(profile_id, branch_id)")
    .is("ended_at", null)
    .is("ends_on", null)
    .lte("starts_on", addDays(today, -LONG_FREEZE_DAYS))
    // A Void, Cancellation or Early end leaves the Freeze row open; only a running Plan holds anything.
    .eq("trainee_plans.status", "active")
    .is("trainee_plans.ended_on", null)
    .order("starts_on")
    .limit(200);
  if (branchIds !== null) query = query.in("trainee_plans.branch_id", [...branchIds]);
  const rows = await query.then((r) =>
    rowsOrThrow<{ id: string; starts_on: string; trainee_plans: { profile_id: string; branch_id: string } }>(r, "freezes"),
  );
  if (rows.length === 0) return [];
  const names = await db
    .from("profiles")
    .select("id, full_name")
    .in("id", [...new Set(rows.map((r) => r.trainee_plans.profile_id))])
    .then((r) => rowsOrThrow<{ id: string; full_name: string | null }>(r, "freeze names"));
  const nameOf = new Map(names.map((n) => [n.id, n.full_name ?? "בלי שם"]));
  return grouped(
    "long_freezes",
    rows.map((r) => ({
      branchId: r.trainee_plans.branch_id,
      entry: {
        id: r.id,
        label: nameOf.get(r.trainee_plans.profile_id) ?? "בלי שם",
        detail: `מוקפא מ-${shortDate(r.starts_on)}`,
        href: `/admin/users/${r.trainee_plans.profile_id}`,
        date: r.starts_on,
      },
    })),
  );
}

interface EndingCandidate {
  readonly profileId: string;
  readonly traineeName: string;
  readonly planName: string;
  readonly branchId: string;
  readonly endsOn: string;
  readonly by: "date" | "sessions";
  readonly sessionsLeft: number | null;
  readonly reportMonth: string;
  readonly phone: string;
}

/**
 * The ending-soon list is the costly read here (every קריית אתא Plan queue,
 * the stored Arbox report, every trainee profile), so the list itself is kept
 * for ten minutes like the menu badge and cleared with it when a Plan changes.
 * Notes and logged calls are read fresh on every load, so picking up a call
 * clears the task at once.
 */
const cachedEndingCandidates = unstable_cache(
  async (): Promise<EndingCandidate[]> => {
    const { ending } = await loadAllEndingRetention();
    return ending.map((row) => ({
      profileId: row.profileId,
      traineeName: row.traineeName,
      planName: row.planName,
      branchId: row.branchId,
      endsOn: row.endsOn,
      by: row.by,
      sessionsLeft: row.sessionsLeft,
      reportMonth: row.noteKey.reportMonth,
      phone: row.noteKey.phone,
    }));
  },
  ["staff-tasks-ending-candidates"],
  { revalidate: 600, tags: [ENDING_SOON_TAG] },
);

/**
 * Plan queues ending soon with no retention note, no trainer assigned and no
 * logged call: nobody has picked the call up. Scoped by the Plan's branch.
 */
export async function endingWithoutCall(db: Db, branchIds: readonly string[] | null): Promise<BranchSignal[]> {
  const candidates = (await cachedEndingCandidates()).filter(
    (row) => branchIds === null || branchIds.includes(row.branchId),
  );
  if (candidates.length === 0) return [];
  const phones = [...new Set(candidates.map((row) => row.phone))];
  const months = [...new Set(candidates.map((row) => row.reportMonth))];
  // Phones grow with the ending list, so both reads go a slice of phones at a time.
  const [notes, calls] = await Promise.all([
    readInChunks(phones, "trainee_phone", () =>
      db
        .from("retention_notes")
        .select("report_month, trainee_phone, note, assigned_trainer_id")
        .in("report_month", months),
    ).then((r) =>
      rowsOrThrow<{ report_month: string; trainee_phone: string; note: string; assigned_trainer_id: string | null }>(
        r,
        "retention notes",
      ),
    ),
    // A logged call writes retention_call_log only, so it is checked apart from the note.
    readInChunks(phones, "trainee_phone", () =>
      db.from("retention_call_log").select("report_month, trainee_phone").in("report_month", months),
    ).then((r) => rowsOrThrow<{ report_month: string; trainee_phone: string }>(r, "retention calls")),
  ]);
  const key = (month: string, phone: string) => `${month}|${phone}`;
  const handled = new Set([
    ...notes.filter((n) => n.note.trim() !== "" || n.assigned_trainer_id !== null).map((n) => key(n.report_month, n.trainee_phone)),
    ...calls.map((c) => key(c.report_month, c.trainee_phone)),
  ]);
  const href = "/admin/retention?tab=ending";
  return grouped(
    "ending_without_call",
    candidates
      .filter((row) => !handled.has(key(row.reportMonth, row.phone)))
      .map((row) => ({
        branchId: row.branchId,
        entry: {
          id: row.profileId,
          label: row.traineeName,
          detail:
            row.by === "sessions"
              ? `${row.planName}, נשארו ${row.sessionsLeft ?? 0} אימונים`
              : `${row.planName}, נגמר ב-${shortDate(row.endsOn)}`,
          href,
          date: row.endsOn,
        },
      })),
  );
}
