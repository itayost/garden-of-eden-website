/**
 * Everything the nightly level job reads, through the service role. Any
 * failed read throws, the Arbox one too: a week counted without its Arbox
 * entrances would read as missed for every Haifa Trainee and could never be
 * counted again.
 */
import "server-only";

import { loadArboxEntrances, type ArboxEntrances } from "@/lib/attendance/arbox";
import { loadFreezeSpans } from "@/lib/attendance/freezes";
import { must, type Db } from "@/lib/attendance/read";
import { loadRosterAttendance } from "@/lib/attendance/roster";
import type { ArboxEntrance, FreezeSpan, RosterAttendance } from "@/lib/attendance/types";
import { resolvePlanQueue } from "@/lib/plans/plan-queue";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { unique } from "@/lib/utils/collections";
import { addDays, daysBetween } from "@/lib/utils/iso-date";
import { loadChargeableQueueRows, loadStoredPlans } from "@/features/plans/lib/queries";
import { loadBranchIdsByProfile } from "@/features/branches/lib/memberships";
import { weekEndOf, type PlanSpan, type TraineeWeeks } from "../week-tally";
import { statusTable, weeksTable, type LevelStatusRow } from "./tables";

interface TraineeRead {
  id: string;
  arbox_user_id: number | null;
}

/** The last week the job finished, or null before its first run. */
export async function lastFinishedWeek(db: Db): Promise<string | null> {
  const { data, error } = await weeksTable(db)
    .select("week_start")
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  return must("player_level_weeks", { data: data as { week_start: string } | null, error })?.week_start ?? null;
}

/**
 * Who the run counts: every active, live trainee, and anyone with a streak
 * still standing (a Trainee who stopped must still lose it week by week).
 */
async function loadTraineeIds(db: Db): Promise<{ trainees: TraineeRead[]; statuses: Map<string, LevelStatusRow> }> {
  const active: TraineeRead[] = must(
    "profiles",
    await readAllPages<TraineeRead>(() =>
      db
        .from("profiles")
        .select("id, arbox_user_id")
        .eq("role", "trainee")
        .eq("is_active", true)
        .is("deleted_at", null)
        .order("id"),
    ),
  );
  const standing: LevelStatusRow[] = must(
    "player_level_status",
    await readAllPages<LevelStatusRow>(() => statusTable(db).select("*").gt("streak_weeks", 0).order("trainee_id")),
  );
  const activeIds = new Set(active.map((t) => t.id));
  const lapsedIds = standing.map((s) => s.trainee_id).filter((id) => !activeIds.has(id));
  const lapsed: TraineeRead[] = must(
    "profiles",
    await readInChunks<TraineeRead>(lapsedIds, "id", () => db.from("profiles").select("id, arbox_user_id").order("id")),
  );
  const trainees = [...active, ...lapsed];
  const statuses: LevelStatusRow[] = must(
    "player_level_status",
    await readInChunks<LevelStatusRow>(
      trainees.map((t) => t.id),
      "trainee_id",
      () => statusTable(db).select("*").order("trainee_id"),
    ),
  );
  return { trainees, statuses: new Map(statuses.map((s) => [s.trainee_id, s])) };
}

/** Each Trainee's resolved Plans as day spans. */
async function loadPlanSpans(db: Db, ids: readonly string[], today: string): Promise<Map<string, PlanSpan[]>> {
  const plans = await loadStoredPlans(db, ids, { onError: "throw" });
  const rows = await loadChargeableQueueRows(db, plans, { onError: "throw" });
  return new Map(
    [...plans].map(([id, own]) => [
      id,
      resolvePlanQueue(own, rows.get(id) ?? [], today).plans.map((p) => ({
        kind: p.plan.kind,
        startsOn: p.startsOn,
        endsOn: p.endsOn,
      })),
    ]),
  );
}

/**
 * The Arbox entrances from `from` to `today`, one read per week: Arbox's
 * report stops at 20 pages of 500 without saying so, and a backlog of weeks
 * in one read could pass it, turning cut days into missed weeks for good.
 */
async function loadArboxByWeek(
  profiles: readonly { id: string; arboxUserId: number | null }[],
  from: string,
  today: string,
): Promise<ArboxEntrances> {
  const starts = Array.from({ length: Math.floor(daysBetween(from, today) / 7) + 1 }, (_, i) => addDays(from, i * 7));
  const reads = await Promise.all(
    starts.map((start) => loadArboxEntrances(profiles, start, weekEndOf(start) < today ? weekEndOf(start) : today)),
  );
  if (reads.some((read) => read.failed)) return { byProfile: new Map(), failed: true };
  const byProfile = new Map<string, ArboxEntrance[]>();
  for (const read of reads) {
    for (const [id, entrances] of read.byProfile) byProfile.set(id, [...(byProfile.get(id) ?? []), ...entrances]);
  }
  return { byProfile, failed: false };
}

export interface JobInput {
  traineeIds: string[];
  statuses: Map<string, LevelStatusRow>;
  weeksOf: (traineeId: string) => TraineeWeeks;
}

export async function loadJobInput(db: Db, from: string, today: string): Promise<JobInput> {
  const { trainees, statuses } = await loadTraineeIds(db);
  const ids = unique(trainees.map((t) => t.id));
  const [roster, arbox, freezes, plans, branches] = await Promise.all([
    loadRosterAttendance(db, ids, from, today),
    loadArboxByWeek(
      trainees.map((t) => ({ id: t.id, arboxUserId: t.arbox_user_id })),
      from,
      today,
    ),
    loadFreezeSpans(db, ids, today),
    loadPlanSpans(db, ids, today),
    loadBranchIdsByProfile(db, ids),
  ]);
  if (arbox.failed) throw new Error("Player levels: the Arbox entrance read failed");
  const arboxLinked = new Set(trainees.flatMap((t) => (t.arbox_user_id === null ? [] : [t.id])));
  const none = { roster: [] as RosterAttendance[], arbox: [] as ArboxEntrance[], freezes: [] as FreezeSpan[] };
  return {
    traineeIds: ids,
    statuses,
    weeksOf: (id) => ({
      roster: roster.get(id) ?? none.roster,
      branchIds: branches.get(id) ?? [],
      arboxDates: (arbox.byProfile.get(id) ?? none.arbox).map((e) => e.date),
      arboxLinked: arboxLinked.has(id),
      freezes: freezes.get(id) ?? none.freezes,
      plans: plans.get(id) ?? [],
    }),
  };
}
