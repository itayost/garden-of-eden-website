import "server-only";

import { readIntakeBrief } from "@/features/online-intake/lib/queries";
import { loadWeekContext } from "@/features/training-week/lib/context";
import { isInBranchScope, type BranchScope } from "@/lib/branches/branch-scope";
import { createAdminClient } from "@/lib/supabase/admin";
import { byFullName, readInChunks } from "@/lib/supabase/in-chunks";
import { addDays } from "@/lib/utils/iso-date";
import { startOfWeek } from "@/lib/utils/schedule-week";
import { BLOCK_TYPES, readBlocks } from "@/lib/workouts/blocks";
import { MAX_PROGRAM_WEEKS, PROGRAM_STARTS, weekIndexOf, type ProgramFrame, type ProgramStart } from "@/lib/workouts/program-draft";
import type { Database } from "@/types/database.generated";
import { TEMPLATE_SELECT_WITH_EXERCISES, type SessionTemplate } from "@/types/session-template";
import { SESSION_SELECT_WITH_EXERCISES, type TrainingSession } from "@/types/training-session";
import { ownEquipment } from "./own-equipment";
import type {
  OnlineTrainee,
  ProgramBoardData,
  ProgramSummary,
  ProgramTemplate,
  ProgramTemplateSummary,
  TrainingMeans,
} from "./types";

/**
 * Reads of the programs of several weeks, all with the service role: the
 * tables are server only, so every caller checks who asks first. A failed
 * read throws: a screen that shows a built day as empty would save over it.
 */

type ProgramRow = Database["public"]["Tables"]["trainee_programs"]["Row"];

const texts = (value: unknown): string[] => (Array.isArray(value) ? value.map((text) => String(text ?? "")) : []);
const startOf = (value: string): ProgramStart => PROGRAM_STARTS.find((start) => start === value) ?? "blank";

const toFrame = (row: ProgramRow): ProgramFrame => ({
  id: row.id,
  name: row.name,
  goal: row.goal ?? "",
  startsOn: row.starts_on,
  weeks: row.weeks,
  trainingDays: row.training_days,
  weekNotes: texts(row.week_notes),
  startsFrom: startOf(row.starts_from),
});

const toSummary = (row: Pick<ProgramRow, "id" | "name" | "starts_on" | "weeks">): ProgramSummary => ({
  id: row.id,
  name: row.name,
  startsOn: row.starts_on,
  weeks: row.weeks,
});

async function readPrograms(traineeId: string): Promise<ProgramRow[]> {
  const { data, error } = await createAdminClient()
    .from("trainee_programs")
    .select("*")
    .eq("trainee_id", traineeId)
    .order("starts_on", { ascending: false });
  if (error) throw new Error(`trainee_programs: ${error.message}`);
  return data;
}

/** The slotless workouts between two days, the newest of each day, as a save finds them. */
export async function readOnlineSessions(traineeId: string, from: string, to: string): Promise<TrainingSession[]> {
  const { data, error } = await createAdminClient()
    .from("training_sessions")
    .select(SESSION_SELECT_WITH_EXERCISES)
    .eq("trainee_id", traineeId)
    .is("slot_id", null)
    .gte("session_date", from)
    .lte("session_date", to)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`training_sessions: ${error.message}`);
  const sessions = data as unknown as TrainingSession[];
  const newest = new Map([...sessions].reverse().map((session) => [session.session_date, session]));
  return [...newest.values()];
}

async function readMeans(traineeId: string): Promise<TrainingMeans> {
  const intake = await readIntakeBrief(traineeId);
  const brief = intake === "failed" ? null : intake;
  const text = (value: unknown) => (typeof value === "string" ? value : null);
  return {
    equipment: ownEquipment(brief?.equipment),
    sessionsPerWeek: text(brief?.sessions_per_week),
    sessionLength: text(brief?.session_length),
  };
}

/** The program screen of the weeks around a day: the program that holds it, or that week alone. */
export async function loadProgramBoard(traineeId: string, date: string): Promise<ProgramBoardData> {
  const [programs, context, means] = await Promise.all([
    readPrograms(traineeId),
    loadWeekContext(traineeId),
    readMeans(traineeId),
  ]);
  const frame = programs.map(toFrame).find((program) => weekIndexOf(program, date) !== null) ?? null;
  const firstDay = startOfWeek(frame?.startsOn ?? date);
  // From a week earlier: "copy from the previous week" works in the first one
  // too. As far as the longest program goes: a week added on the screen must
  // show what is already built there.
  const sessions = await readOnlineSessions(
    traineeId,
    addDays(firstDay, -7),
    addDays(firstDay, (frame ? MAX_PROGRAM_WEEKS : 1) * 7 - 1),
  );
  return { programs: programs.map(toSummary), frame, firstDay, sessions, context, means };
}

/** The program a player is in on a day, for a line on the workout page; null with none, or on a failed read. */
export async function loadProgramOn(traineeId: string, date: string): Promise<{ name: string; week: number; weeks: number } | null> {
  const { data, error } = await createAdminClient()
    .from("trainee_programs")
    .select("name, starts_on, weeks")
    .eq("trainee_id", traineeId);
  if (error) {
    console.error("loadProgramOn failed:", error.message);
    return null;
  }
  for (const row of data) {
    const week = weekIndexOf({ startsOn: row.starts_on, weeks: row.weeks }, date);
    if (week !== null) return { name: row.name, week, weeks: row.weeks };
  }
  return null;
}

interface TemplateDayLite {
  week_index: number;
  day_index: number;
  blocks: unknown;
  exercises: { id: string }[];
}

/** Every program template, newest edit first, with what its first week holds. */
export async function loadProgramTemplates(): Promise<ProgramTemplateSummary[]> {
  const { data, error } = await createAdminClient()
    .from("program_templates")
    .select(
      "id, name, goal, weeks, days_per_week, created_by_name, days:session_templates(week_index, day_index, blocks, exercises:session_template_exercises(id))",
    )
    .eq("days.week_index", 0)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`program_templates: ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    goal: row.goal ?? "",
    weeks: row.weeks,
    daysPerWeek: row.days_per_week,
    createdByName: row.created_by_name,
    firstWeek: (row.days as unknown as TemplateDayLite[])
      .map((day) => ({
        index: day.day_index,
        blockNames: (readBlocks(day.blocks) ?? []).map((block) => block.name || BLOCK_TYPES[block.type].label),
        exerciseCount: day.exercises.length,
      }))
      .sort((a, b) => a.index - b.index),
  }));
}

/** One program template with every workout, in order; null when there is none. */
export async function loadProgramTemplate(id: string): Promise<ProgramTemplate | null> {
  const db = createAdminClient();
  const [head, days] = await Promise.all([
    db.from("program_templates").select("*").eq("id", id).maybeSingle(),
    db
      .from("session_templates")
      .select(TEMPLATE_SELECT_WITH_EXERCISES)
      .eq("program_template_id", id)
      .order("week_index")
      .order("day_index"),
  ]);
  const error = head.error ?? days.error;
  if (error) throw new Error(`program template: ${error.message}`);
  if (!head.data) return null;
  const rows = days.data as unknown as (SessionTemplate & { week_index: number; day_index: number })[];
  return {
    id: head.data.id,
    name: head.data.name,
    goal: head.data.goal ?? "",
    weeks: head.data.weeks,
    daysPerWeek: head.data.days_per_week,
    createdByName: head.data.created_by_name,
    weekNotes: texts(head.data.week_notes),
    startsFrom: startOf(head.data.starts_from),
    days: rows.map((day) => ({
      week: day.week_index,
      index: day.day_index,
      blocks: day.blocks,
      exercises: [...day.exercises].sort((a, b) => a.order_index - b.order_index),
    })),
  };
}

/** The active trainees of the online branches the caller may see, by name. */
export async function loadOnlineTrainees(scope: BranchScope): Promise<OnlineTrainee[]> {
  const db = createAdminClient();
  const { data: branches, error } = await db.from("branches").select("id").eq("is_online", true).eq("is_active", true);
  if (error) throw new Error(`branches: ${error.message}`);
  // A hybrid trainee is in scope through any of their branches, so the scope is asked of all of them.
  const members = await readInChunks<{ profile_id: string }>(
    branches.map((branch) => branch.id),
    "branch_id",
    () => db.from("profile_branches").select("profile_id").order("profile_id"),
  );
  if (members.error) throw new Error(`profile_branches: ${members.error.message}`);
  const ids = [...new Set(members.data.map((row) => row.profile_id))];
  const people = await readInChunks<{ id: string; full_name: string | null; branches: { branch_id: string }[] }>(ids, "id", () =>
    db
      .from("profiles")
      .select("id, full_name, branches:profile_branches!profile_branches_profile_id_fkey(branch_id)")
      .eq("role", "trainee")
      .eq("is_active", true)
      .is("deleted_at", null)
      .order("id"),
  );
  if (people.error) throw new Error(`profiles: ${people.error.message}`);
  return people.data
    .filter((person) => isInBranchScope(scope, person.branches.map((row) => row.branch_id)))
    .sort(byFullName)
    .map((person) => ({ id: person.id, name: person.full_name ?? "בלי שם" }));
}
