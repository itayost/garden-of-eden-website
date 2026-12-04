import type { StaffTask, TaskTone } from "./types";

/**
 * How the board lays tasks out. Pure, so the order is pinned by tests.
 *
 * A plain trainer reads by time (להיום, השבוע, כשיש זמן). A branch manager
 * and an admin carry more than one kind of work, so they read by whose it
 * is first (שלך, הסניף, לבדיקתך) and by time inside each.
 */

export type BoardKind = "trainer" | "manager" | "admin";

export interface BoardSection {
  readonly key: string;
  readonly title: string;
  readonly tasks: readonly StaffTask[];
}

const TONE_ORDER: Record<TaskTone, number> = { late: 0, today: 1, soon: 2, later: 3 };

/** Late first, then today, then this week; older work first inside a tone. */
export function compareTasks(a: StaffTask, b: StaffTask): number {
  return TONE_ORDER[a.tone] - TONE_ORDER[b.tone] || a.rank - b.rank || a.id.localeCompare(b.id);
}

const sorted = (tasks: readonly StaffTask[]) => [...tasks].sort(compareTasks);

function section(key: string, title: string, tasks: readonly StaffTask[]): BoardSection[] {
  return tasks.length === 0 ? [] : [{ key, title, tasks: sorted(tasks) }];
}

/** A "later" task waits for a quiet moment wherever it came from. */
const isLater = (task: StaffTask) => task.section === "later" || task.tone === "later";

export function arrangeBoard(
  tasks: readonly StaffTask[],
  kind: BoardKind,
  branchTitle: string,
): BoardSection[] {
  const later = tasks.filter(isLater);
  const active = tasks.filter((task) => !isLater(task));

  if (kind === "trainer") {
    return [
      ...section("today", "להיום", active.filter((t) => t.tone === "late" || t.tone === "today")),
      ...section("week", "השבוע", active.filter((t) => t.tone === "soon")),
      ...section("later", "כשיש זמן", later),
    ];
  }

  const mine = active.filter((t) => t.section === "mine");
  const branch = active.filter((t) => t.section === "branch");
  const review = active.filter((t) => t.section === "review");
  return [
    ...section("review", "לבדיקתך", review),
    ...section("mine", "שלך", mine),
    ...section("branch", branchTitle, branch),
    ...section("later", "כשיש זמן", later),
  ];
}

/** The line under the greeting: how much is open and how much of it is late. */
/**
 * The line under the greeting. "להיום" counts late and today together, as the
 * trainer's להיום section does, so the line and the section agree. With a
 * source that failed to load, "all closed" would be a claim the board cannot
 * make, so it says what is missing instead.
 */
export function boardSummary(tasks: readonly StaffTask[], someFailed = false): string {
  const open = tasks.filter((t) => !isLater(t));
  if (open.length === 0) return someFailed ? "חלק מהמשימות לא נטענו." : "אין משימות פתוחות. הכול סגור.";
  const late = open.filter((t) => t.tone === "late").length;
  const urgent = late + open.filter((t) => t.tone === "today").length;
  const head = open.length === 1 ? "משימה אחת פתוחה." : `${open.length} משימות פתוחות.`;
  if (urgent === 0) return head;
  const forToday = urgent === 1 ? "אחת להיום" : `${urgent} להיום`;
  if (late === 0) return `${head} ${forToday}.`;
  if (late === urgent) return `${head} ${forToday}, ${urgent === 1 ? "והיא" : "כולן"} באיחור.`;
  return `${head} ${forToday}, מהן ${late === 1 ? "אחת" : late} באיחור.`;
}
