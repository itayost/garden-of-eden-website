import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { rosterReadSlices } from "@/lib/plans/roster-read-bounds";
import {
  planStart,
  resolvePlanQueue,
  type PlanInQueue,
  type PlanStart,
  type PlanQueue,
  type QueuePlan,
  type QueueRow,
} from "@/lib/plans/plan-queue";
import { nextPlanStart } from "@/lib/plans/next-plan-start";
import { PLAN_FREEZES_EMBED, toQueuePlan, type PlanFreezeRow } from "@/lib/plans/queue-plan-row";
import { orderPlanName } from "@/lib/plans/manual-card";
import type { OnlinePlan } from "@/lib/plans/online-plan";
import { arboxCardName } from "@/lib/plans/arbox-card-name";
import type { Order, PlanProduct, PlanStatus, TraineePlan } from "@/types/plans";
import { getSubject } from "@/features/view-as/lib/subject";

type ProductBits = Pick<PlanProduct, "name_he" | "kind">;

/** A stored Plan with its product and its sale-time terms in the queue's shape. */
export type StoredPlan = TraineePlan & { product: ProductBits | null } & QueuePlan & {
  /** Its order was paid in Arbox: it renews there. */
  paidInArbox: boolean;
};


/** What every screen shows for one Trainee, all from the one Plan queue. */
export interface PlanQueueView {
  queue: PlanQueue<StoredPlan>;
  /** The Plan to name: current, else next, else the last that ended. */
  shown: PlanInQueue<StoredPlan>;
  /** shown.plan, the stored row. */
  plan: StoredPlan;
  product: ProductBits;
  status: PlanStatus;
  /** Sessions left on the whole queue; null when it holds no Card. */
  sessionsLeft: number | null;
  /** The last day of the queue. */
  endsOn: string;
}

const FALLBACK_PRODUCT: ProductBits = { name_he: "מסלול", kind: "subscription" };

function planName(
  product: ProductBits & Pick<PlanProduct, "sessions_total">,
  order: Pick<Order, "payment_method" | "terms_sessions_total" | "terms_duration_days">,
  planSessions: number | null,
): string {
  return order.payment_method === "arbox"
    ? arboxCardName(product, planSessions)
    : orderPlanName(product.name_he, order);
}

/**
 * What a loader does with a failed read. Screens log it and show nothing
 * (the default); a job that must not act on half an answer asks it to throw.
 */
export interface LoadOptions {
  readonly onError?: "log" | "throw";
}

function readFailed(loader: string, error: { message: string }, options: LoadOptions): void {
  if (options.onError === "throw") throw new Error(`${loader}: ${error.message}`);
  console.error(`${loader} error:`, error);
}

/** Every Plan of these Trainees with its product, grouped by Trainee. */
export async function loadStoredPlans(
  db: SupabaseClient,
  profileIds: readonly string[],
  options: LoadOptions = {},
): Promise<Map<string, StoredPlan[]>> {
  const result = new Map<string, StoredPlan[]>();
  // A staff list asks for every trainee at once: a slice of ids per request.
  const { data, error } = await readInChunks<
    TraineePlan & {
      product: (ProductBits & Pick<PlanProduct, "sessions_total">) | null;
      order: Pick<Order, "payment_method" | "terms_sessions_total" | "terms_duration_days"> | null;
      plan_freezes: PlanFreezeRow[] | null;
    }
  >(profileIds, "profile_id", () =>
    typedFrom(db, "trainee_plans")
      .select(
        `*, product:plan_products(name_he, kind, sessions_total), order:orders!trainee_plans_order_id_fkey(payment_method, terms_sessions_total, terms_duration_days), ${PLAN_FREEZES_EMBED}`,
      )
      .order("id"),
  );
  if (error) {
    readFailed("loadStoredPlans", error, options);
    return result;
  }
  for (const { order, product, ...row } of data) {
    // Every screen names the Plan from here: a manual Card by the terms its
    // order was sold on (an Adjustment changes the Plan's terms, not the sale),
    // an Arbox Card by its own sessions.
    const named = product && order ? { name_he: planName(product, order, row.sessions_total), kind: product.kind } : product;
    const stored: StoredPlan = { ...toQueuePlan({ ...row, product: named }), paidInArbox: order?.payment_method === "arbox" };
    result.set(row.profile_id, [...(result.get(row.profile_id) ?? []), stored]);
  }
  return result;
}

interface RosterRow {
  id: string;
  trainee_id: string;
  cancelled_at: string | null;
  late_cancel: boolean;
  slot: { schedule_date: string; start_time: string; branch_id: string | null; called_off_at: string | null } | null;
}

const ROSTER_SELECT =
  "id, trainee_id, cancelled_at, late_cancel, slot:daily_schedule_slots!inner(schedule_date, start_time, branch_id, called_off_at)";

/** Roster rows grouped by Trainee, in the queue's shape. */
function groupQueueRows(data: readonly RosterRow[]): Map<string, QueueRow[]> {
  const result = new Map<string, QueueRow[]>();
  for (const row of data) {
    if (!row.slot) continue;
    const queueRow: QueueRow = {
      id: row.id,
      schedule_date: row.slot.schedule_date,
      start_time: row.slot.start_time,
      branch_id: row.slot.branch_id,
      cancelled_at: row.cancelled_at,
      late_cancel: row.late_cancel,
      called_off: row.slot.called_off_at !== null,
    };
    result.set(row.trainee_id, [...(result.get(row.trainee_id) ?? []), queueRow]);
  }
  return result;
}

/**
 * Roster rows of these Trainees, grouped by Trainee, a slice of Trainees per
 * request and page by page: PostgREST caps a response at 1000 rows, and a
 * silently truncated roster would undercount every queue. Every row the
 * Trainee ever had: for a read that also places a new Plan or tries a
 * Booking. To resolve stored queues only, `loadChargeableQueueRows` reads less.
 */
export async function loadQueueRows(
  db: SupabaseClient,
  profileIds: readonly string[],
  options: LoadOptions = {},
): Promise<Map<string, QueueRow[]>> {
  const { data, error } = await readInChunks<RosterRow>(profileIds, "trainee_id", () =>
    typedFrom(db, "daily_schedule_slot_trainees").select(ROSTER_SELECT).order("id"),
  );
  if (error) {
    readFailed("loadQueueRows", error, options);
    return new Map();
  }
  return groupQueueRows(data);
}

/**
 * The roster rows that can be charged to these stored Plans: each Trainee's
 * rows from the earliest day any of their Plans may start
 * (`rosterReadSlices`), so a staff list does not read years of history.
 * `resolvePlanQueue` over these rows gives the same queue as over every row.
 * Only for resolving these Plans: a new Plan or a Booking needs `loadQueueRows`.
 */
export async function loadChargeableQueueRows(
  db: SupabaseClient,
  plans: ReadonlyMap<string, readonly QueuePlan[]>,
  options: LoadOptions = {},
): Promise<Map<string, QueueRow[]>> {
  const slices = await Promise.all(
    rosterReadSlices(plans).map(({ ids, from }) =>
      readAllPages<RosterRow>(() =>
        typedFrom(db, "daily_schedule_slot_trainees")
          .select(ROSTER_SELECT)
          .in("trainee_id", ids)
          .gte("slot.schedule_date", from)
          .order("id"),
      ),
    ),
  );
  const failed = slices.find((slice) => slice.error !== null);
  if (failed?.error) {
    readFailed("loadChargeableQueueRows", failed.error, options);
    return new Map();
  }
  return groupQueueRows(slices.flatMap((slice) => slice.data));
}

/** The screen view of one resolved queue; null when there is nothing to show. */
export function toPlanQueueView(queue: PlanQueue<StoredPlan>): PlanQueueView | null {
  if (!queue.shown || !queue.status || !queue.endsOn) return null;
  return {
    queue,
    shown: queue.shown,
    plan: queue.shown.plan,
    product: queue.shown.plan.product ?? FALLBACK_PRODUCT,
    status: queue.status,
    sessionsLeft: queue.sessionsLeft,
    endsOn: queue.endsOn,
  };
}

/** The same view with an online Plan as the one to name; `queue` stays the training queue. */
export function onlinePlanView(queue: PlanQueue<StoredPlan>, online: OnlinePlan<StoredPlan>): PlanQueueView {
  return {
    queue,
    shown: online.shown,
    plan: online.shown.plan,
    product: online.shown.plan.product ?? FALLBACK_PRODUCT,
    status: online.status,
    sessionsLeft: null,
    endsOn: online.endsOn,
  };
}

/**
 * The Plan queue of each Trainee who has one.
 *
 * Takes the service-role client: trainee_plans is readable by its owner, but
 * the roster tables are staff-only, so the count needs the admin client for
 * everyone. Callers gate on the session first. `onError: "throw"` makes a
 * failed read of either table throw instead of reading as fewer queues.
 */
export async function loadPlanQueues(
  db: SupabaseClient,
  profileIds: readonly string[],
  today: string,
  options: LoadOptions = {},
): Promise<Map<string, PlanQueueView>> {
  return planQueuesOf(db, await loadStoredPlans(db, profileIds, options), today, options);
}

/** The queues of Plans already loaded by loadStoredPlans(), for a caller that also reads the Plans. */
export async function planQueuesOf(
  db: SupabaseClient,
  plans: ReadonlyMap<string, StoredPlan[]>,
  today: string,
  options: LoadOptions = {},
): Promise<Map<string, PlanQueueView>> {
  const result = new Map<string, PlanQueueView>();
  const rows = await loadChargeableQueueRows(db, plans, options);
  for (const [profileId, own] of plans) {
    const view = toPlanQueueView(resolvePlanQueue(own, rows.get(profileId) ?? [], today));
    if (view) result.set(profileId, view);
  }
  return result;
}

/**
 * The signed-in Trainee's own queue. The user client proves who is asking;
 * the admin client does the read because the roster tables are staff-only.
 */
export async function loadOwnPlanQueue(today: string): Promise<PlanQueueView | null> {
  const subject = await getSubject();
  if (!subject) return null;
  const { userId } = subject;
  const map = await loadPlanQueues(createAdminClient(), [userId], today);
  return map.get(userId) ?? null;
}

/** Whether a Trainee has a Plan current or queued, so a new one waits behind it. */
export async function hasPlansAhead(db: SupabaseClient, profileId: string, today: string): Promise<boolean> {
  const [plans, rows] = await Promise.all([loadStoredPlans(db, [profileId]), loadQueueRows(db, [profileId])]);
  return resolvePlanQueue(plans.get(profileId) ?? [], rows.get(profileId) ?? [], today).ahead.length > 0;
}

/** When a training Plan bought today would start for this Trainee, for the agreement a renewal signs. */
export async function loadNextPlanStart(db: SupabaseClient, profileId: string, today: string): Promise<PlanStart> {
  const [plans, rows] = await Promise.all([loadStoredPlans(db, [profileId]), loadQueueRows(db, [profileId])]);
  return nextPlanStart(plans.get(profileId) ?? [], rows.get(profileId) ?? [], today);
}

/**
 * Where the Plan an order bought sits in its Trainee's queue: when it starts,
 * in a parent's words, and its own last day. Null when there is no such Plan.
 */
export async function loadPlanPlacement(
  db: SupabaseClient,
  profileId: string,
  orderId: string,
  today: string,
): Promise<{ start: PlanStart | null; endsOn: string } | null> {
  const [plans, rows] = await Promise.all([loadStoredPlans(db, [profileId]), loadQueueRows(db, [profileId])]);
  const own = plans.get(profileId) ?? [];
  const stored = own.find((p) => p.order_id === orderId);
  if (!stored) return null;
  const queue = resolvePlanQueue(own, rows.get(profileId) ?? [], today);
  const entry = queue.plans.find((e) => e.plan.id === stored.id);
  // An Add-on is outside the queue and keeps its stored window.
  return { start: planStart(queue, stored.id, today), endsOn: entry?.expiresOn ?? stored.ends_on };
}
