/**
 * The approval queue's words and choices: which tab a row is in, the week in
 * one sentence, "נוספו נתונים", and the week and
 * tab the URL asks for. Pure: the loaders and the page put them together.
 */
import { isValidDateString } from "@/lib/validations/common";
import type { ReportAudience } from "./report-token";
import { reportWeekStart } from "./report-week";

/**
 * "proposals" is the Goal proposals (הצעות יעד): open proposals of every
 * Assessment, not of the week, and never a report's tab (`tabOf`).
 */
export type QueueTab = "held" | "pending" | "approved" | "sent" | "missed_you" | "absent" | "proposals";

export type TabCounts = Record<QueueTab, number>;

/** The tabs in the order the page shows them: what needs a person first, the Goal proposals last. */
export const QUEUE_TABS: readonly { tab: QueueTab; label: string }[] = [
  { tab: "held", label: "מעוכבים" },
  { tab: "pending", label: "ממתינים לאישור" },
  { tab: "approved", label: "אושרו" },
  { tab: "sent", label: "נשלחו" },
  { tab: "missed_you", label: "התגעגענו" },
  { tab: "absent", label: "לא הגיעו 3 שבועות" },
  { tab: "proposals", label: "הצעות יעד" },
];

const REPORT_TABS: Readonly<Record<string, QueueTab>> = {
  held: "held",
  pending: "pending",
  approved: "approved",
  sent: "sent",
  not_sent: "sent",
};

/**
 * A report is in the tab of its status ("נשלחו" holds the sent and the not
 * sent); "התגעגענו" and the absent list have their own tabs whatever their
 * status. Null for a kind or status the queue does not know.
 */
export function tabOf(kind: string, status: string): QueueTab | null {
  if (kind === "missed_you") return "missed_you";
  if (kind === "absent") return "absent";
  if (kind !== "report") return null;
  return Object.hasOwn(REPORT_TABS, status) ? REPORT_TABS[status] : null;
}

export function tabCounts(tabs: readonly QueueTab[]): TabCounts {
  const zero: TabCounts = { held: 0, pending: 0, approved: 0, sent: 0, missed_you: 0, absent: 0, proposals: 0 };
  return tabs.reduce((counts, tab) => ({ ...counts, [tab]: counts[tab] + 1 }), zero);
}

function isTab(value: string | undefined): value is QueueTab {
  return QUEUE_TABS.some((t) => t.tab === value);
}

/** The requested tab, else the first that has rows, else מעוכבים. */
export function pickTab(requested: string | undefined, counts: TabCounts): QueueTab {
  if (isTab(requested)) return requested;
  return QUEUE_TABS.find((t) => counts[t.tab] > 0)?.tab ?? "held";
}

/**
 * The list's filters: לטיפול holds the held and the pending together, the
 * held first, so one list is the morning's work; the others are one tab each.
 */
export type QueueFilter = "todo" | "approved" | "sent" | "missed_you" | "absent" | "proposals";

export const QUEUE_FILTERS: readonly { filter: QueueFilter; label: string; tabs: readonly QueueTab[] }[] = [
  { filter: "todo", label: "לטיפול", tabs: ["held", "pending"] },
  { filter: "approved", label: "אושרו", tabs: ["approved"] },
  { filter: "sent", label: "נשלחו", tabs: ["sent"] },
  { filter: "missed_you", label: "התגעגענו", tabs: ["missed_you"] },
  { filter: "absent", label: "לא הגיעו 3 שבועות", tabs: ["absent"] },
  { filter: "proposals", label: "הצעות יעד", tabs: ["proposals"] },
];

function tabsOf(filter: QueueFilter): readonly QueueTab[] {
  return QUEUE_FILTERS.find((f) => f.filter === filter)?.tabs ?? [];
}

export function filterCount(filter: QueueFilter, counts: TabCounts): number {
  return tabsOf(filter).reduce((sum, tab) => sum + counts[tab], 0);
}

/** The requested filter (an old held or pending link is לטיפול), else the first with rows, else לטיפול. */
export function pickFilter(requested: string | undefined, counts: TabCounts): QueueFilter {
  if (requested === "held" || requested === "pending") return "todo";
  const asked = knownFilter(requested);
  if (asked) return asked;
  return QUEUE_FILTERS.find((f) => filterCount(f.filter, counts) > 0)?.filter ?? "todo";
}

/** The rows of a filter, in the order of its tabs (held before pending), each tab in its own order. */
export function filterRows<T extends { tab: QueueTab }>(rows: readonly T[], filter: QueueFilter): T[] {
  return tabsOf(filter).flatMap((tab) => rows.filter((row) => row.tab === tab));
}

/** The row after the open one, the first when the open one is not listed, none after the last. */
export function nextReportId(rows: readonly { id: string }[], currentId: string): string | null {
  const at = rows.findIndex((row) => row.id === currentId);
  if (at === -1) return rows[0]?.id ?? null;
  return rows[at + 1]?.id ?? null;
}

/**
 * "68 דוחות" and "9 לטיפול, 2 מהם מעוכבים": the week's reports in words.
 * "התגעגענו", the absent and the Goal proposals are not reports of the week.
 */
export function weekSummary(counts: TabCounts): { total: string | null; todo: string | null } {
  const { held } = counts;
  const todo = held + counts.pending;
  const total = todo + counts.approved + counts.sent;
  return {
    total: total === 0 ? null : total === 1 ? "דוח אחד" : `${total} דוחות`,
    todo: todo === 0 ? null : `${todo === 1 ? "אחד" : todo} לטיפול${heldPart(held, todo)}`,
  };
}

function heldPart(held: number, todo: number): string {
  if (held === 0) return "";
  if (held === todo) return held === 1 ? ", והוא מעוכב" : ", כולם מעוכבים";
  return held === 1 ? ", אחד מהם מעוכב" : `, ${held} מהם מעוכבים`;
}

/** "3 אימונים" from the Fact sheet's count, which is stored as json; null when there is none. */
export function trainingsLabel(total: unknown): string | null {
  if (typeof total !== "number" || total <= 0) return null;
  return total === 1 ? "אימון אחד" : `${total} אימונים`;
}

/**
 * "נוספו נתונים": a Shift report naming the Trainee arrived after the text
 * was written. Compares instants, so offsets do not matter.
 */
export function hasNewData(writtenAt: string | null, eventTimes: readonly string[]): boolean {
  if (writtenAt === null) return false;
  const written = Date.parse(writtenAt);
  return eventTimes.some((at) => Date.parse(at) > written);
}

/** Words split by any whitespace: the count the guardrails hold on. */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => word !== "").length;
}

/** The week picker's choices: the weeks with rows and the current week, newest first. */
export function weekChoices(stored: readonly string[], current: string): string[] {
  return [...new Set([current, ...stored])].sort((a, b) => b.localeCompare(a));
}

/** A requested Report week (its Friday), else the current one. */
export function pickWeek(requested: string | undefined, current: string): string {
  if (requested && isValidDateString(requested) && reportWeekStart(requested) === requested) return requested;
  return current;
}

export interface QueueLocation {
  week: string;
  branch?: string;
  tab?: QueueFilter;
  report?: string;
}

/** The queue page's URL for a week, branch, tab and open report. */
export function queueHref(location: QueueLocation): string {
  const query = new URLSearchParams({ week: location.week });
  if (location.branch) query.set("branch", location.branch);
  if (location.tab) query.set("tab", location.tab);
  if (location.report) query.set("report", location.report);
  return `/admin/weekly-reports?${query.toString()}`;
}

/** The reader named in ?for=, the player when none or another is named. */
export function pickAudience(requested: string | undefined): ReportAudience {
  return requested === "parent" ? "parent" : "player";
}

/** A filter named in a URL, or undefined for none or an unknown one. */
export function knownFilter(requested: string | undefined): QueueFilter | undefined {
  return QUEUE_FILTERS.find((f) => f.filter === requested)?.filter;
}

/**
 * The staff story preview of a report for one reader. It keeps the queue's
 * branch and filter, so its way back opens the report where it was.
 */
export function storyHref(
  reportId: string,
  audience: ReportAudience,
  location: { branch?: string; tab?: QueueFilter },
): string {
  const query = new URLSearchParams({ for: audience });
  if (location.branch) query.set("branch", location.branch);
  if (location.tab) query.set("tab", location.tab);
  return `/admin/weekly-reports/${reportId}/story?${query.toString()}`;
}
