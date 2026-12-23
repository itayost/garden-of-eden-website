import type { WeekContext } from "@/features/training-week/lib/context";
import type { EquipmentKind } from "@/features/workouts/lib/exercise-options";
import type { ProgramFrame, ProgramStart } from "@/lib/workouts/program-draft";
import type { SessionTemplateExercise } from "@/types/session-template";
import type { TrainingSession } from "@/types/training-session";

/** A trainee's program in a list. */
export interface ProgramSummary {
  id: string;
  name: string;
  startsOn: string;
  weeks: number;
}

/** What an online trainee said in the intake about how they can train. */
export interface TrainingMeans {
  /** Null when they named nothing the library can filter by. */
  equipment: EquipmentKind[] | null;
  sessionsPerWeek: string | null;
  sessionLength: string | null;
}

/** Everything the program screen of one trainee opens with. */
export interface ProgramBoardData {
  /** Every program of the trainee, newest first. */
  programs: ProgramSummary[];
  /** The one that holds the asked day, or null for a week in no program. */
  frame: ProgramFrame | null;
  /** The Sunday of the first week shown. */
  firstDay: string;
  /** The workouts of those weeks and of the week before them, one a day. */
  sessions: TrainingSession[];
  context: WeekContext;
  means: TrainingMeans;
}

/** One workout of a program template. */
export interface ProgramTemplateDay {
  week: number;
  index: number;
  /** The stored block list; read it through readBlocks(). */
  blocks: unknown;
  exercises: SessionTemplateExercise[];
}

interface ProgramTemplateHead {
  id: string;
  name: string;
  goal: string;
  weeks: number;
  daysPerWeek: number;
  createdByName: string;
}

export interface ProgramTemplate extends ProgramTemplateHead {
  weekNotes: string[];
  startsFrom: ProgramStart;
  days: ProgramTemplateDay[];
}

/** A program template in the list, with what its first week holds. */
export interface ProgramTemplateSummary extends ProgramTemplateHead {
  firstWeek: { index: number; blockNames: string[]; exerciseCount: number }[];
}

/** An online trainee a template can be given to. */
export interface OnlineTrainee {
  id: string;
  name: string;
}
