import "server-only";

import type { StaffTask } from "../types";
import {
  changeRequestsTask,
  chargingOrdersTask,
  doneTasksTask,
  type ChangeRequestRow,
  type ChargingOrderRow,
} from "../rules/review";
import { rowsOrThrow, type Db } from "./db";

/** Tasks trainers closed that no admin has looked at yet. */
export async function doneTasksForReview(db: Db, today: string): Promise<StaffTask[]> {
  const rows = await db
    .from("trainer_tasks")
    .select("id, title, completed_at, completed_by, completion_note")
    .eq("status", "done")
    .is("admin_seen_at", null)
    .not("completed_at", "is", null)
    .order("completed_at")
    .limit(100)
    .then((r) =>
      rowsOrThrow<{
        id: string;
        title: string;
        completed_at: string | null;
        completed_by: string | null;
        completion_note: string | null;
      }>(r, "done tasks"),
    );
  if (rows.length === 0) return [];
  const ids = [...new Set(rows.flatMap((r) => (r.completed_by ? [r.completed_by] : [])))];
  const names =
    ids.length === 0
      ? []
      : await db
          .from("profiles")
          .select("id, full_name")
          .in("id", ids)
          .then((r) => rowsOrThrow<{ id: string; full_name: string | null }>(r, "task closers"));
  const nameOf = new Map(names.map((n) => [n.id, n.full_name]));
  return doneTasksTask(
    rows.map((r) => ({
      id: r.id,
      title: r.title,
      completed_at: r.completed_at as string,
      completed_by_name: r.completed_by ? (nameOf.get(r.completed_by) ?? null) : null,
      completion_note: r.completion_note,
    })),
    today,
  );
}

export async function pendingShiftRequests(db: Db, today: string): Promise<StaffTask[]> {
  const rows = await db
    .from("shift_change_requests")
    .select("id, trainer_name, created_at, requested_start_time, requested_end_time")
    .eq("status", "pending")
    .order("created_at")
    .limit(100)
    .then((r) => rowsOrThrow<ChangeRequestRow>(r, "shift requests"));
  return changeRequestsTask(rows, today);
}

export async function chargingOrders(db: Db, now: Date): Promise<StaffTask[]> {
  const rows = await db
    .from("orders")
    .select("id, child_name, updated_at")
    .eq("status", "charging")
    .order("updated_at")
    .limit(50)
    .then((r) => rowsOrThrow<ChargingOrderRow>(r, "charging orders"));
  return chargingOrdersTask(rows, now);
}
