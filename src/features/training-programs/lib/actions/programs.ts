"use server";

import { revalidatePath } from "next/cache";

import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidUUID } from "@/lib/validations/common";
import {
  firstProblem,
  openProgramSchema,
  saveProgramSchema,
  type OpenProgramInput,
  type SaveProgramInput,
} from "@/lib/validations/training-program";
import { readBlocks } from "@/lib/workouts/blocks";
import { placeOnDate, programEnd } from "@/lib/workouts/program-draft";
import { toRpcExercises } from "@/lib/workouts/rpc-exercises";
import { loadProgramTemplate, readOnlineSessions } from "../queries";
import { traineeProblem, writeProgram, type SavedDay } from "../save-rpc";

type SaveResult = { success: true; data: { programId: string | null; days: SavedDay[] } } | { error: string };

/** Everything the coach changed on the program screen, in one transaction. */
export async function saveProgramAction(input: SaveProgramInput): Promise<SaveResult> {
  const { error: authError, user, profile } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  const parsed = saveProgramSchema.safeParse(input);
  if (!parsed.success) return { error: firstProblem(parsed.error) };
  const { traineeId, program, days, removed } = parsed.data;

  const problem = await traineeProblem(traineeId);
  if (problem) return { error: problem };

  const result = await writeProgram({
    traineeId,
    program,
    days: days.map((day) => ({ ...day, exercises: toRpcExercises(day.exercises) })),
    removed,
    builder: { id: user!.id, name: profile!.full_name ?? "מאמן" },
  });
  if ("error" in result) return result;
  revalidatePath("/admin/schedule");
  return { success: true, data: result };
}

type OpenResult =
  | { success: true; data: { startsOn: string; built: number; skipped: number } }
  | { error: string };

/**
 * Opens a program for a trainee. From a template, its workouts are built at
 * once on the chosen days; a day that already has a workout is left as it is
 * and counted in `skipped`, with the workouts whose day is before the start.
 */
export async function openProgramAction(input: OpenProgramInput): Promise<OpenResult> {
  const { error: authError, user, profile } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  const parsed = openProgramSchema.safeParse(input);
  if (!parsed.success) return { error: firstProblem(parsed.error) };
  const { traineeId, templateId, ...frame } = parsed.data;

  const problem = await traineeProblem(traineeId);
  if (problem) return { error: problem };

  try {
    const template = templateId ? await loadProgramTemplate(templateId) : null;
    if (templateId && !template) return { error: "התבנית לא נמצאה" };
    if (template && template.daysPerWeek !== frame.trainingDays.length) {
      return { error: `בתבנית יש ${template.daysPerWeek} אימונים בשבוע. צריך לבחור מספר ימים זהה` };
    }

    const program = {
      ...frame,
      id: null,
      weeks: template?.weeks ?? frame.weeks,
      weekNotes: template?.weekNotes ?? [],
      startsFrom: template?.startsFrom ?? frame.startsFrom,
    };
    const placed = (template?.days ?? []).flatMap((day) => {
      const date = placeOnDate(day, frame);
      return date ? [{ date, day }] : [];
    });
    const built = placed.length
      ? new Set((await readOnlineSessions(traineeId, frame.startsOn, programEnd(program))).map((session) => session.session_date))
      : new Set<string>();
    const days = placed.filter(({ date }) => !built.has(date));

    const result = await writeProgram({
      traineeId,
      program,
      days: days.map(({ date, day }) => ({
        date,
        label: null,
        blocks: readBlocks(day.blocks),
        // Stored rows of the template, under the columns' own names; a new session's rows get new ids.
        exercises: day.exercises.map((exercise, index) => ({ ...exercise, id: null, exercise: undefined, order_index: index })),
      })),
      removed: [],
      builder: { id: user!.id, name: profile!.full_name ?? "מאמן" },
    });
    if ("error" in result) return result;
    revalidatePath("/admin/schedule");
    return {
      success: true,
      data: { startsOn: frame.startsOn, built: days.length, skipped: (template?.days.length ?? 0) - days.length },
    };
  } catch (error) {
    console.error("openProgramAction failed:", error);
    return { error: "שגיאה בפתיחת התוכנית" };
  }
}

/** Deletes the program's frame. The workouts stay on their days. */
export async function deleteProgramAction(programId: string): Promise<{ success: true } | { error: string }> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(programId)) return { error: "מזהה תוכנית לא תקין" };

  const db = createAdminClient();
  const { data, error: readError } = await db.from("trainee_programs").select("trainee_id").eq("id", programId).maybeSingle();
  if (readError) {
    console.error("deleteProgramAction read failed:", readError);
    return { error: "שגיאה במחיקת התוכנית" };
  }
  if (!data) return { success: true };
  const scopeError = await assertTraineeInScope(data.trainee_id);
  if (scopeError) return { error: scopeError };

  const { error } = await db.from("trainee_programs").delete().eq("id", programId);
  if (error) {
    console.error("deleteProgramAction failed:", error);
    return { error: "שגיאה במחיקת התוכנית" };
  }
  return { success: true };
}
