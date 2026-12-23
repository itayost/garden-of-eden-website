import "server-only";

import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.generated";

/** What the database refuses a save for, in the staff's words. */
const REFUSALS: Record<string, string> = {
  program_overlap: "בחלק מהשבועות האלה כבר יש לשחקן תוכנית אחרת",
  program_missing: "התוכנית נמחקה בינתיים. רעננו את הדף",
  template_missing: "התבנית נמחקה בינתיים. רעננו את הדף",
  session_completed: "אי אפשר למחוק אימון שהשחקן כבר סיים",
};

export const refusalText = (message: string, otherwise: string) =>
  Object.entries(REFUSALS).find(([code]) => message.includes(code))?.[1] ?? otherwise;

/** The Hebrew error when no program may be written for this trainee, or null. The caller is staff already. */
export async function traineeProblem(traineeId: string): Promise<string | null> {
  const { data, error } = await createAdminClient()
    .from("profiles")
    .select("id")
    .eq("id", traineeId)
    .eq("role", "trainee")
    .eq("is_active", true)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) {
    console.error("traineeProblem read failed:", error);
    return "שגיאה באימות המתאמן";
  }
  return data ? assertTraineeInScope(traineeId) : "המתאמן אינו קיים או אינו פעיל";
}

/** A day stored by a save, with the ids its rows got. */
export interface SavedDay {
  date: string;
  sessionId: string;
  rows: { id: string; exerciseId: string }[];
}

interface ProgramWrite {
  traineeId: string;
  /** The checked frame, or null for a week in no program. */
  program: {
    id: string | null;
    name: string;
    goal: string | null;
    startsOn: string;
    weeks: number;
    trainingDays: number[];
    weekNotes: string[];
    startsFrom: string;
  } | null;
  days: { date: string; label: string | null; blocks: unknown; exercises: unknown[] }[];
  removed: string[];
  builder: { id: string; name: string };
}

/** save_trainee_program: all of it, or nothing. */
export async function writeProgram({
  traineeId,
  program,
  days,
  removed,
  builder,
}: ProgramWrite): Promise<{ programId: string | null; days: SavedDay[] } | { error: string }> {
  const { data, error } = await createAdminClient().rpc("save_trainee_program", {
    p_trainee_id: traineeId,
    p_program: program && {
      id: program.id,
      name: program.name,
      goal: program.goal,
      starts_on: program.startsOn,
      weeks: program.weeks,
      training_days: program.trainingDays,
      week_notes: program.weekNotes.slice(0, program.weeks),
      starts_from: program.startsFrom,
    },
    p_days: days.map((day) => ({
      session_date: day.date,
      day_label: day.label,
      blocks: day.blocks,
      exercises: day.exercises,
    })) as Json,
    p_removed: removed,
    p_builder: builder.id,
    p_builder_name: builder.name,
  });
  if (error) {
    console.error("save_trainee_program failed:", error);
    return { error: refusalText(error.message, "שגיאה בשמירת התוכנית") };
  }
  const saved = data as unknown as { program_id: string | null; days: { date: string; session_id: string; rows: SavedDay["rows"] }[] };
  return {
    programId: saved.program_id,
    days: saved.days.map((day) => ({ date: day.date, sessionId: day.session_id, rows: day.rows })),
  };
}
