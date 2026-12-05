import "server-only";

import { readInChunks } from "@/lib/supabase/in-chunks";
import { unique } from "@/lib/utils/collections";
import { addDays } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import type { StaffTask } from "../types";
import type { BranchSignal, BranchSignalKey, SignalEntry } from "../rules/branch-signals";
import {
  BUILDS_WINDOW_DAYS,
  COACHED_WINDOW_DAYS,
  firstAssessmentTask,
  missingBirthdateEntries,
  neverAssessedEntries,
  STAFFING_AHEAD_DAYS,
  trainedTrainees,
  TRAINING_WINDOW_DAYS,
  unbuiltSessionsTask,
  unlinkedNameEntries,
  unstaffedSlotEntries,
  type RosterRow,
  type SessionRow,
  type SlotRow,
} from "../rules/training";
import { rowsOrThrow, type Db } from "./db";

export interface TrainingRead {
  readonly personal: readonly StaffTask[];
  /** Empty unless branch signals were asked for. */
  readonly signals: readonly BranchSignal[];
}

interface SlotRecord {
  id: string;
  branch_id: string | null;
  schedule_date: string;
  start_time: string;
  called_off_at: string | null;
  daily_schedule_slot_trainers: { trainer_id: string | null; trainer_name: string }[];
}

const SLOT_COLUMNS =
  "id, branch_id, schedule_date, start_time, called_off_at, daily_schedule_slot_trainers(trainer_id, trainer_name)";

const toSlot = (r: SlotRecord): SlotRow => ({
  id: r.id,
  branch_id: r.branch_id,
  schedule_date: r.schedule_date,
  start_time: r.start_time,
  called_off_at: r.called_off_at,
  trainerIds: r.daily_schedule_slot_trainers.flatMap((t) => (t.trainer_id ? [t.trainer_id] : [])),
  trainerCount: r.daily_schedule_slot_trainers.filter((t) => t.trainer_id !== null || t.trainer_name.trim() !== "").length,
});

/** Every Slot of these branches (null: all) between two days. */
async function branchSlots(db: Db, branchIds: readonly string[] | null, from: string, until: string): Promise<SlotRow[]> {
  const { data, error } = await readInChunks<SlotRecord>(branchIds, "branch_id", () =>
    db.from("daily_schedule_slots").select(SLOT_COLUMNS).gte("schedule_date", from).lte("schedule_date", until).order("id"),
  );
  if (error) throw new Error(`slots: ${error.message}`);
  return data.map(toSlot);
}

/** The Slots this trainer runs between two days. */
async function trainerSlots(db: Db, trainerId: string, from: string, until: string): Promise<SlotRow[]> {
  const rows = await db
    .from("daily_schedule_slot_trainers")
    .select(`daily_schedule_slots!inner(${SLOT_COLUMNS})`)
    .eq("trainer_id", trainerId)
    .gte("daily_schedule_slots.schedule_date", from)
    .lte("daily_schedule_slots.schedule_date", until)
    .then((r) => rowsOrThrow<{ daily_schedule_slots: SlotRecord }>(r, "my slots"));
  return rows.map((r) => toSlot(r.daily_schedule_slots));
}

async function rosterOf(db: Db, slotIds: readonly string[]): Promise<RosterRow[]> {
  if (slotIds.length === 0) return [];
  const { data, error } = await readInChunks<RosterRow>(slotIds, "slot_id", () =>
    db
      .from("daily_schedule_slot_trainees")
      .select("id, slot_id, trainee_id, trainee_name, cancelled_at, removed_at")
      // Every rule reads only rows still on the roster.
      .is("cancelled_at", null)
      .is("removed_at", null)
      .order("id"),
  );
  if (error) throw new Error(`roster: ${error.message}`);
  return data;
}

async function assessedOf(db: Db, traineeIds: readonly string[]): Promise<Set<string>> {
  if (traineeIds.length === 0) return new Set();
  const { data, error } = await readInChunks<{ user_id: string }>(traineeIds, "user_id", () =>
    db.from("player_assessments").select("user_id").is("deleted_at", null).order("id"),
  );
  if (error) throw new Error(`assessments: ${error.message}`);
  return new Set(data.map((r) => r.user_id));
}

interface TraineeProfile {
  id: string;
  created_at: string | null;
  birthdate: string | null;
  role: string | null;
  deleted_at: string | null;
}

async function profilesOf(db: Db, traineeIds: readonly string[]): Promise<Map<string, TraineeProfile>> {
  if (traineeIds.length === 0) return new Map();
  const { data, error } = await readInChunks<TraineeProfile>(traineeIds, "id", () =>
    db.from("profiles").select("id, created_at, birthdate, role, deleted_at").order("id"),
  );
  if (error) throw new Error(`profiles: ${error.message}`);
  return new Map(data.map((p) => [p.id, p]));
}

/** Branches that built at least one session lately: one small read per branch. */
async function buildingBranchesOf(db: Db, branchIds: readonly string[], today: string): Promise<Set<string>> {
  const since = addDays(today, -(BUILDS_WINDOW_DAYS - 1));
  const built = await Promise.all(
    branchIds.map(async (branchId) => {
      const rows = await db
        .from("training_sessions")
        .select("id, daily_schedule_slots!inner(branch_id)")
        .eq("daily_schedule_slots.branch_id", branchId)
        .gte("session_date", since)
        .limit(1)
        .then((r) => rowsOrThrow<{ id: string }>(r, "built sessions"));
      return rows.length > 0 ? [branchId] : [];
    }),
  );
  return new Set(built.flat());
}

async function sessionsOf(db: Db, slotIds: readonly string[]): Promise<SessionRow[]> {
  if (slotIds.length === 0) return [];
  return db
    .from("training_sessions")
    .select("slot_id, trainee_id")
    .in("slot_id", [...slotIds])
    .then((r) => rowsOrThrow<SessionRow>(r, "sessions"));
}


const openedDay = (p: TraineeProfile | undefined) => (p?.created_at ? israelDateStr(p.created_at) : "");

const live = (p: TraineeProfile | undefined) => p !== undefined && p.role === "trainee" && p.deleted_at === null;

/**
 * Calendar work. Every viewer gets their own first Assessments and sessions
 * to build. With branchIds (a manager's branches, or null for an admin's
 * all), the branch signals too, from one read of those branches' Slots.
 */
export async function trainingWork(
  db: Db,
  viewerId: string,
  signalBranches: readonly string[] | null | undefined,
  today: string,
  now: Date,
): Promise<TrainingRead> {
  const withSignals = signalBranches !== undefined;
  const from = addDays(today, -((withSignals ? TRAINING_WINDOW_DAYS : COACHED_WINDOW_DAYS) - 1));
  const until = addDays(today, withSignals ? STAFFING_AHEAD_DAYS - 1 : 1);

  const nowTime = israelClock(now);
  // A manager's own Slots can be in a branch they only belong to.
  const [branchRead, mineRead] = await Promise.all([
    withSignals ? branchSlots(db, signalBranches, from, until) : Promise.resolve([]),
    trainerSlots(db, viewerId, addDays(today, -(COACHED_WINDOW_DAYS - 1)), addDays(today, 1)),
  ]);
  const slotById = new Map([...branchRead, ...mineRead].map((s) => [s.id, s]));
  const slots = [...slotById.values()];

  const tomorrow = addDays(today, 1);
  const soonMine = mineRead.filter((s) => s.schedule_date === today || s.schedule_date === tomorrow);
  const soonBranches = unique(soonMine.flatMap((s) => (s.branch_id ? [s.branch_id] : [])));
  // No rule reads the roster of a Called off Slot or of a Slot after tomorrow.
  const rosterSlotIds = slots.filter((s) => s.called_off_at === null && s.schedule_date <= tomorrow).map((s) => s.id);
  const [roster, building, sessions] = await Promise.all([
    rosterOf(db, rosterSlotIds),
    buildingBranchesOf(db, soonBranches, today),
    sessionsOf(db, soonMine.map((s) => s.id)),
  ]);
  const trained = trainedTrainees(slots, roster, today, nowTime, withSignals ? TRAINING_WINDOW_DAYS : COACHED_WINDOW_DAYS);
  const traineeIds = trained.map((t) => t.traineeId);
  const [assessed, profiles] = await Promise.all([assessedOf(db, traineeIds), profilesOf(db, traineeIds)]);
  const liveTrained = trained.filter((t) => live(profiles.get(t.traineeId)));

  const opened = new Map(liveTrained.map((t) => [t.traineeId, openedDay(profiles.get(t.traineeId))]));
  const personal = [
    ...firstAssessmentTask(liveTrained, assessed, opened, viewerId, today),
    ...unbuiltSessionsTask(soonMine, roster, sessions, building, viewerId, today, nowTime),
  ];
  if (!withSignals) return { personal, signals: [] };

  const inScope = (branchId: string) => signalBranches === null || signalBranches.includes(branchId);
  const signals: BranchSignal[] = [];
  const add = (key: BranchSignalKey, byBranch: Map<string, SignalEntry[]>) => {
    for (const [branchId, entries] of byBranch) {
      if (inScope(branchId)) signals.push({ key, branchId, entries });
    }
  };
  add("never_assessed", neverAssessedEntries(liveTrained, assessed));
  add("unlinked_roster_names", unlinkedNameEntries(branchRead, roster, today));
  add("slots_without_trainer", unstaffedSlotEntries(branchRead, today, nowTime));
  add("missing_birthdate", missingBirthdateEntries(liveTrained, new Set([...profiles.values()].flatMap((p) => (p.birthdate ? [p.id] : [])))));
  return { personal, signals };
}

