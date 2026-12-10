import "server-only";

import { loadStoredPlans } from "@/features/plans/lib/queries";
import { holdsOnlinePlanOn } from "@/lib/course-access/activity";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy } from "@/lib/utils/collections";
import type { BranchSignal } from "../rules/branch-signals";
import { onlineSessionSpan, onlineSignals, onlineWeeks, type OnlineTrainee } from "../rules/online";
import { rowsOrThrow, type Db } from "./db";

/**
 * The online track's tasks (stage 4) for the online branches among
 * `branchIds` (null: every branch, an admin): the live trainees of those
 * branches, their intakes, their sessions from last week to next week and
 * their Plans. Read on the caller's scope, like the absence list, so a plain
 * coach of an online branch gets them too. Nothing is read for a caller with
 * no online branch.
 */
export async function onlineWork(db: Db, branchIds: readonly string[] | null, today: string): Promise<BranchSignal[]> {
  const branches = rowsOrThrow(
    await db.from("branches").select("id").eq("is_online", true).eq("is_active", true),
    "online branches",
  );
  const onlineIds = new Set(branches.map((b) => b.id));
  const wanted = [...onlineIds].filter((id) => branchIds === null || branchIds.includes(id));
  if (wanted.length === 0) return [];

  const members = rowsOrThrow(
    await readAllPages(() =>
      db.from("profile_branches").select("profile_id, branch_id").in("branch_id", wanted).order("profile_id").order("branch_id"),
    ),
    "online members",
  );
  const branchesOf = groupBy(members, (m) => m.profile_id);
  // Live trainees only: the builder opens only an active trainee.
  const profiles = rowsOrThrow(
    await readInChunks([...branchesOf.keys()], "id", () =>
      db.from("profiles").select("id, full_name").eq("role", "trainee").eq("is_active", true).is("deleted_at", null).order("id"),
    ),
    "online trainees",
  );
  if (profiles.length === 0) return [];
  const ids = profiles.map((p) => p.id);

  const span = onlineSessionSpan(today);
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
        .select("id, trainee_id, session_date, completed_at, slot_id")
        .gte("session_date", span.from)
        .lte("session_date", span.to)
        .order("id"),
    ).then((r) => rowsOrThrow(r, "online sessions")),
    loadStoredPlans(db, ids, { onError: "throw" }),
  ]);

  const nextSunday = onlineWeeks(today).nextWeek[0];
  const trainees: OnlineTrainee[] = profiles.map((p) => ({
    id: p.id,
    name: p.full_name || "ללא שם",
    branchIds: (branchesOf.get(p.id) ?? []).map((m) => m.branch_id),
  }));
  return onlineSignals(
    {
      trainees,
      intakes,
      sessions,
      planToday: new Set(ids.filter((id) => holdsOnlinePlanOn(plans.get(id), onlineIds, today))),
      planNextWeek: new Set(ids.filter((id) => holdsOnlinePlanOn(plans.get(id), onlineIds, nextSunday))),
    },
    today,
  );
}
