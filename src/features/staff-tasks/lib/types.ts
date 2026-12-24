/**
 * Staff tasks (משימות צוות): what a trainer, a branch manager or an admin
 * still has to do, derived from data that already exists. Nothing here is
 * stored: a task appears while its rule holds and is gone once the work is
 * done (ADR-0001). The admin-assigned `trainer_tasks` are one source among
 * the others.
 */

/** How pressing a task is. Drives its section on a trainer's board and its chip. */
export type TaskTone = "late" | "today" | "soon" | "later";

/** Where a task sits on the board. */
export type TaskSection = "mine" | "branch" | "review" | "later";

/** Lucide icon names the board knows how to draw. */
export type TaskIcon =
  | "report"
  | "clock"
  | "news"
  | "checklist"
  | "phone"
  | "ruler"
  | "lead"
  | "sign"
  | "link"
  | "refresh"
  | "snow"
  | "user"
  | "calendar"
  | "card"
  | "dumbbell"
  | "stethoscope"
  | "message";

/** One line inside an expanded task, such as a trainee or a date. */
export interface TaskItem {
  readonly id: string;
  readonly label: string;
  readonly detail: string | null;
  readonly href: string;
  readonly actionLabel: string;
}

/** A person to call, with the hour and a call button: a line of a task that is a call list. */
export interface TaskCall {
  readonly leadId: string;
  readonly name: string;
  readonly phone: string | null;
  /** The day and the hour, one line each: ["אתמול", "17:00"], ["13:00"]. */
  readonly when: readonly string[];
  readonly late: boolean;
  readonly detail: string | null;
  readonly href: string;
}

export interface StaffTask {
  /** Stable across loads: `<source>` or `<source>:<subject>`. */
  readonly id: string;
  readonly source: string;
  readonly section: TaskSection;
  readonly tone: TaskTone;
  /** The chip beside the title ("באיחור", "עד 13:00"); null shows none. */
  readonly dueLabel: string | null;
  readonly icon: TaskIcon;
  readonly title: string;
  readonly detail: string | null;
  readonly href: string;
  /** Null for a task whose lines carry their own buttons. */
  readonly actionLabel: string | null;
  readonly items: readonly TaskItem[];
  /** People to call, in place of `items`. */
  readonly calls?: readonly TaskCall[];
  /** The list stands open, with nothing to press first. */
  readonly listOpen?: boolean;
  /**
   * Order inside a tone, smaller first. Sources use the age of the oldest
   * thing in the task, in days, negated, so older work comes first.
   */
  readonly rank: number;
}

/** A branch as a column of the admin's table. */
export interface BranchColumn {
  readonly id: string;
  readonly name: string;
}
