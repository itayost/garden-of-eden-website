import "server-only";

import { typedFrom } from "@/lib/supabase/helpers";
import { israelClock } from "@/lib/utils/israel-time";
import { OPEN_LEAD_STATUSES } from "@/types/leads";
import {
  callbacksUntil,
  callbackTasks,
  isCallbackOf,
  type CallbackRow,
  type NoAnswerRow,
} from "../rules/callbacks";
import type { StaffTask } from "../types";
import { rowsOrThrow, type Db } from "./db";

interface CallbackRecord extends Omit<CallbackRow, "tab_slug"> {
  readonly lead_tabs: { slug: string } | null;
}

/** More promised calls than anyone makes in a week; the earliest are kept. */
const MAX_CALLBACKS = 200;

/** The leads the viewer has to call back, up to a week ahead: an admin gets their own, like everyone. */
export async function myLeadCallbacks(db: Db, userId: string, today: string, now: Date): Promise<StaffTask[]> {
  const records = rowsOrThrow<CallbackRecord>(
    await typedFrom(db, "leads")
      .select(
        "id, name, phone, callback_on, callback_time, callback_note, callback_set_by, callback_set_at, assigned_trainer_id, assigned_trainer:profiles!leads_assigned_trainer_id_fkey(role, is_active, deleted_at), lead_tabs(slug)",
      )
      .in("status", OPEN_LEAD_STATUSES)
      .lte("callback_on", callbacksUntil(today))
      .or(`assigned_trainer_id.eq.${userId},callback_set_by.eq.${userId}`)
      .order("callback_on")
      .limit(MAX_CALLBACKS),
    "lead callbacks",
  );
  const rows: CallbackRow[] = records
    .map(({ lead_tabs, ...row }) => ({ ...row, tab_slug: lead_tabs?.slug ?? null }))
    .filter((row) => isCallbackOf(row, userId));
  if (rows.length === 0) return [];

  const since = rows.reduce((at, row) => (row.callback_set_at < at ? row.callback_set_at : at), rows[0].callback_set_at);
  const tries = rowsOrThrow<NoAnswerRow>(
    await db
      .from("lead_contact_log")
      .select("lead_id, created_at")
      .eq("outcome", "no_answer")
      .in("lead_id", rows.map((row) => row.id))
      .gte("created_at", since),
    "unanswered calls",
  );
  return callbackTasks(rows, tries, today, israelClock(now));
}
