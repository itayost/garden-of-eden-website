import "server-only";

import { loadStoredPlans } from "@/features/plans/lib/queries";
import { holdsOnlinePlanOn } from "@/lib/course-access/activity";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy } from "@/lib/utils/collections";
import type { BranchSignal } from "../rules/branch-signals";
import { onlineSessionSpan, onlineSignals, onlineWeeks, type OnlineTrainee } from "../rules/online";
import { rowsOrThrow, type Db } from "./db";

/**
 * The online track's tasks (stage 4) for the active online branches among
 * `branchIds` (null: every branch, an admin): the live trainees of those
 * branches, their intakes, their online workouts from last week to next week
 * and their Plans. Read on the caller's scope, like the absence list, so a
 * plain coach of an online branch gets them too. Nothing is read for a caller
 * with no online branch.
 */
export async function onlineWork(
  db: Db,
  onlineBranchIds: readonly string[],
  branchIds: readonly string[] | null,
  today: string,
): Promise<BranchSignal[]> {
  const wanted = onlineBranchIds.filter((id) => branchIds === null || branchIds.includes(id));
  if (wanted.length === 0) return [];

  // Live trainees only (the builder opens only an active trainee), joined in
  // the membership read.
  const members = rowsOrThrow(
    await readAllPages(() =>
      db
        .from("profile_branches")
        .select("profile_id, branch_id, profiles!inner(full_name)")
        .in("branch_id", wanted)
        .eq("profiles.role", "trainee")
        .eq("profiles.is_active", true)
        .is("profiles.deleted_at", null)
        .order("profile_id")
        .order("branch_id"),
    ),
    "online trainees",
  );
  if (members.length === 0) return [];
  const byTrainee = groupBy(members, (m) => m.profile_id);
  const ids = [...byTrainee.keys()];

  const weeks = onlineWeeks(today);
  const span = onlineSessionSpan(weeks);
  const [intakes, sessions, plans] = await Promise.all([
    readInChunks(ids, "trainee_id", () =>
      db
        .from("online_intakes")
        .select("trainee_id, submitted_at, doctor_reasons, doctor_cleared_at, read_at")
        .or("read_at.is.null,doctor_cleared_at.is.null")
        .order("trainee_id"),
    ).then((r) => rowsOrThrow(r, "online intakes")),
    readInChunks(ids, "trainee_id", () =>
      db
        .from("training_sessions")
        .select("trainee_id, session_date, completed_at, slot_id")
        .gte("session_date", span.from)
        .lte("session_date", span.to)
        .is("slot_id", null)
        .order("id"),
    ).then((r) => rowsOrThrow(r, "online sessions")),
    loadStoredPlans(db, ids, { onError: "throw" }),
  ]);

  const online = new Set(onlineBranchIds);
  const planOn = (day: string) => new Set(ids.filter((id) => holdsOnlinePlanOn(plans.get(id), online, day)));
  const trainees: OnlineTrainee[] = [...byTrainee].map(([id, rows]) => ({
    id,
    name: rows[0].profiles.full_name || "ללא שם",
    branchIds: rows.map((m) => m.branch_id),
  }));
  return onlineSignals(
    { trainees, intakes, sessions, planToday: planOn(today), planNextWeek: planOn(weeks.nextWeek[0]) },
    today,
  );
}
