"use server";

import { revalidatePath } from "next/cache";

import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidUUID } from "@/lib/validations/common";
import {
  firstProblem,
  saveProgramTemplateSchema,
  type SaveProgramTemplateInput,
} from "@/lib/validations/training-program";
import { MAX_PROGRAM_NAME } from "@/lib/workouts/program-draft";
import { toRpcExercises } from "@/lib/workouts/rpc-exercises";
import type { Json } from "@/types/database.generated";
import { loadProgramTemplate } from "../queries";
import { refusalText } from "../save-rpc";

const TEMPLATES_PATH = "/admin/workouts/templates";

type TemplateResult = { success: true; id: string } | { error: string };

interface TemplateWrite {
  id: string | null;
  name: string;
  goal: string | null;
  weeks: number;
  daysPerWeek: number;
  weekNotes: string[];
  startsFrom: string;
  days: { week: number; index: number; blocks: unknown; exercises: unknown[] }[];
}

async function writeTemplate(template: TemplateWrite, builder: { id: string; name: string }): Promise<TemplateResult> {
  const { data, error } = await createAdminClient().rpc("save_program_template", {
    p_template: {
      id: template.id,
      name: template.name,
      goal: template.goal,
      weeks: template.weeks,
      // A week may hold more workouts than was planned at first.
      days_per_week: Math.max(template.daysPerWeek, ...template.days.map((day) => day.index + 1)),
      week_notes: template.weekNotes.slice(0, template.weeks),
      starts_from: template.startsFrom,
    },
    p_days: template.days.map((day) => ({
      week_index: day.week,
      day_index: day.index,
      blocks: day.blocks,
      exercises: day.exercises,
    })) as Json,
    p_builder: builder.id,
    p_builder_name: builder.name,
  });
  if (error) {
    console.error("save_program_template failed:", error);
    return { error: refusalText(error.message, "שגיאה בשמירת התבנית") };
  }
  revalidatePath(TEMPLATES_PATH);
  return { success: true, id: data };
}

/** Saves a whole program as a template, or a template that was edited. Every staff member may, as with the other templates. */
export async function saveProgramTemplateAction(input: SaveProgramTemplateInput): Promise<TemplateResult> {
  const { error: authError, user, profile } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  const parsed = saveProgramTemplateSchema.safeParse(input);
  if (!parsed.success) return { error: firstProblem(parsed.error) };
  if (parsed.data.days.some((day) => day.week >= parsed.data.weeks)) return { error: "אימון מחוץ לשבועות של התבנית" };

  return writeTemplate(
    { ...parsed.data, days: parsed.data.days.map((day) => ({ ...day, exercises: toRpcExercises(day.exercises) })) },
    { id: user!.id, name: profile!.full_name ?? "מאמן" },
  );
}

/** A copy under a new name, credited to whoever made it. */
export async function duplicateProgramTemplateAction(id: string): Promise<TemplateResult> {
  const { error: authError, user, profile } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(id)) return { error: "מזהה תבנית לא תקין" };

  try {
    const template = await loadProgramTemplate(id);
    if (!template) return { error: "התבנית לא נמצאה" };
    const suffix = " (עותק)";
    return await writeTemplate(
      {
        ...template,
        id: null,
        name: `${template.name.slice(0, MAX_PROGRAM_NAME - suffix.length)}${suffix}`,
        days: template.days.map((day) => ({
          ...day,
          exercises: day.exercises.map((exercise) => ({ ...exercise, id: null, exercise: undefined })),
        })),
      },
      { id: user!.id, name: profile!.full_name ?? "מאמן" },
    );
  } catch (error) {
    console.error("duplicateProgramTemplateAction failed:", error);
    return { error: "שגיאה בשכפול התבנית" };
  }
}

/** Deletes a template with its workouts. Programs opened from it are copies and stay. */
export async function deleteProgramTemplateAction(id: string): Promise<{ success: true } | { error: string }> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };
  if (!isValidUUID(id)) return { error: "מזהה תבנית לא תקין" };

  const { error } = await createAdminClient().from("program_templates").delete().eq("id", id);
  if (error) {
    console.error("deleteProgramTemplateAction failed:", error);
    return { error: "שגיאה במחיקת התבנית" };
  }
  revalidatePath(TEMPLATES_PATH);
  return { success: true };
}
