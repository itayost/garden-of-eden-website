import { ABSENT_AFTER_DAYS } from "@/features/absence/lib/rules";
import { RECENT_WINDOW_DAYS } from "@/lib/attendance/recent";
import { daysBetween } from "@/lib/utils/iso-date";
import type { StaffTask, TaskIcon, TaskItem, TaskSection, TaskTone } from "../types";

/**
 * Branch signals: work that belongs to a branch rather than to one person.
 * A branch manager sees them as tasks for the branches they manage; an admin
 * sees them as one table, a column per branch. Both come from the same
 * entries, so the two never disagree. Pure.
 */

export const BRANCH_SIGNAL_KEYS = [
  "whatsapp_waiting",
  "absent_players",
  "ending_without_call",
  "unsigned_agreements",
  "open_payment_links",
  "never_assessed",
  "unlinked_roster_names",
  "slots_without_trainer",
  "long_freezes",
  "online_doctor_clearance",
  "online_intake_unread",
  "online_week_unbuilt",
  "online_week_missed",
  "missing_birthdate",
] as const;

export type BranchSignalKey = (typeof BRANCH_SIGNAL_KEYS)[number];

export interface SignalEntry {
  readonly id: string;
  readonly label: string;
  readonly detail: string | null;
  readonly href: string;
  /** The day the entry is anchored to (sold, sent, trained, slot day), YYYY-MM-DD. */
  readonly date: string;
}

export interface BranchSignal {
  readonly key: BranchSignalKey;
  readonly branchId: string;
  readonly entries: readonly SignalEntry[];
}

interface SignalSpec {
  readonly icon: TaskIcon;
  readonly section: TaskSection;
  readonly title: (count: number) => string;
  readonly detail: (oldestDays: number) => string;
  readonly tone: (oldestDays: number, soonestDays: number) => TaskTone;
  readonly dueLabel: (oldestDays: number, soonestDays: number) => string | null;
  readonly itemAction: string;
  /** The page an admin opens from the table. */
  readonly listHref: string;
  readonly matrixLabel: string;
  readonly matrixNote: string;
}

const plural = (count: number, one: string, many: (n: number) => string) => (count === 1 ? one : many(count));
/** The chip on the oldest waiting entry. */
export const waiting = (days: number) => (days <= 0 ? "מהיום" : days === 1 ? "ממתין יום" : `ממתין ${days} ימים`);
/** The staff trainee page. */
export const traineeHref = (profileId: string) => `/admin/users/${profileId}`;
/** How long ago something came in. */
export const ago = (days: number) => (days <= 0 ? "מהיום" : days === 1 ? "מאתמול" : `לפני ${days} ימים`);

export const SIGNAL_SPECS: Record<BranchSignalKey, SignalSpec> = {
  whatsapp_waiting: {
    icon: "message",
    section: "branch",
    title: (n) => plural(n, "שיחת וואטסאפ אחת מחכה לתשובה", (c) => `${c} שיחות וואטסאפ מחכות לתשובה`),
    detail: () => "לקוחות כתבו למספר המערכת ומחכים לצוות. עונים ממסך השיחות ומסמנים טופל.",
    // Late from the second day: a message that came in last night is today's work.
    tone: (d) => (d >= 2 ? "late" : "today"),
    dueLabel: (d) => waiting(d),
    itemAction: "לשיחה",
    listHref: "/admin/whatsapp",
    matrixLabel: "שיחות וואטסאפ ממתינות",
    matrixNote: "מספר המערכת 054",
  },
  absent_players: {
    icon: "phone",
    section: "branch",
    title: (n) =>
      plural(n, `שחקן אחד לא התאמן ${ABSENT_AFTER_DAYS} יום`, (c) => `${c} שחקנים לא התאמנו ${ABSENT_AFTER_DAYS} יום`),
    detail: () => "אף אחד עוד לא תיעד איתם שיחה. מתקשרים, מבינים למה, ומתעדים את השיחה.",
    tone: () => "soon",
    dueLabel: () => null,
    itemAction: "לשיחה",
    listHref: "/admin/retention?tab=absent",
    matrixLabel: `לא התאמנו ${ABSENT_AFTER_DAYS} יום, בלי שיחה`,
    matrixNote: `התאמנו ב-${RECENT_WINDOW_DAYS} הימים האחרונים`,
  },
  ending_without_call: {
    icon: "refresh",
    section: "branch",
    title: (n) => plural(n, "מסלול אחד נגמר ואף אחד לא רשם שיחה", (c) => `${c} מסלולים נגמרים ואף אחד לא רשם שיחה`),
    detail: () => "אין הערת שימור ואין מאמן אחראי. אפשר לרשום ולהקצות מעמוד השימור.",
    tone: () => "soon",
    dueLabel: () => "השבוע",
    itemAction: "לשימור",
    listHref: "/admin/retention?tab=ending",
    matrixLabel: "מסלולים שנגמרים בלי שיחה",
    matrixNote: "אין הערה ואין מאמן אחראי",
  },
  unsigned_agreements: {
    icon: "sign",
    section: "branch",
    title: (n) => plural(n, "הורה אחד עוד לא חתם על ההסכם", (c) => `${c} הורים עוד לא חתמו על ההסכם`),
    detail: (d) => `מכירות של הצוות. הראשון נמכר ${ago(d)}. ההורה חותם מהקישור שקיבל בוואטסאפ.`,
    tone: (d) => (d >= 7 ? "late" : "soon"),
    dueLabel: (d) => waiting(d),
    itemAction: "לשחקן",
    listHref: "/admin/orders",
    matrixLabel: "הסכמים שלא נחתמו",
    matrixNote: "יותר מיומיים אחרי המכירה",
  },
  open_payment_links: {
    icon: "link",
    section: "branch",
    title: (n) => plural(n, "קישור תשלום אחד לא שולם", (c) => `${c} קישורי תשלום לא שולמו`),
    detail: (d) => `נשלחו להורים והתשלום לא הגיע. הראשון נשלח ${ago(d)}.`,
    tone: () => "soon",
    dueLabel: (d) => waiting(d),
    itemAction: "לשחקן",
    listHref: "/admin/orders",
    matrixLabel: "קישורי תשלום פתוחים",
    matrixNote: "יותר מ-3 ימים",
  },
  never_assessed: {
    icon: "ruler",
    section: "branch",
    title: (n) => plural(n, "שחקן אחד מתאמן בלי מבדק", (c) => `${c} שחקנים מתאמנים בלי מבדק`),
    detail: () => "התאמנו בחודש האחרון ואין להם אף מבדק. בלי מבדק אין יעדים ואין השוואה לבני הגיל.",
    tone: () => "soon",
    dueLabel: () => null,
    itemAction: "למבדק",
    listHref: "/admin/assessments",
    matrixLabel: "מתאמנים בלי מבדק",
    matrixNote: "התאמנו בחודש האחרון",
  },
  unlinked_roster_names: {
    icon: "user",
    section: "branch",
    title: (n) => plural(n, "שם אחד ביומן בלי חשבון", (c) => `${c} שמות ביומן בלי חשבון`),
    detail: () => "שם שהוקלד ביד לא נספר במסלול ולא נכנס לדוח השבועי. מקשרים אותו מהיומן.",
    tone: () => "soon",
    dueLabel: () => null,
    itemAction: "ליומן",
    listHref: "/admin/calendar",
    matrixLabel: "שמות ביומן בלי חשבון",
    matrixNote: "בשבועיים האחרונים",
  },
  slots_without_trainer: {
    icon: "calendar",
    section: "branch",
    title: (n) => plural(n, "אימון אחד בלי מאמן בשבוע הקרוב", (c) => `${c} אימונים בלי מאמן בשבוע הקרוב`),
    detail: () => "אין מאמן משובץ. משבצים מהיומן.",
    tone: (_o, soonest) => (soonest <= 1 ? "today" : "soon"),
    dueLabel: (_o, soonest) => (soonest <= 0 ? "היום" : soonest === 1 ? "מחר" : `בעוד ${soonest} ימים`),
    itemAction: "ליומן",
    listHref: "/admin/calendar",
    matrixLabel: "אימונים בלי מאמן",
    matrixNote: "בשבעת הימים הקרובים",
  },
  long_freezes: {
    icon: "snow",
    section: "branch",
    title: (n) => plural(n, "הקפאה אחת פתוחה יותר מ-21 יום", (c) => `${c} הקפאות פתוחות יותר מ-21 יום`),
    detail: () => "הקפאה בלי תאריך סיום. כל עוד היא פתוחה, המסלול שבתור אחריה לא מתחיל.",
    tone: () => "soon",
    dueLabel: () => null,
    itemAction: "לשחקן",
    listHref: "/admin/users",
    matrixLabel: "הקפאות פתוחות",
    matrixNote: "יותר מ-21 יום, בלי סיום",
  },
  online_doctor_clearance: {
    icon: "stethoscope",
    section: "branch",
    title: (n) => plural(n, "שחקן אונליין אחד מחכה לאישור רופא", (c) => `${c} שחקני אונליין מחכים לאישור רופא`),
    detail: () => "השאלון ביקש אישור רופא, ועד שמסמנים שהוא התקבל האימונים נעולים. השחקן שולח אותו בוואטסאפ.",
    tone: (d) => (d >= 3 ? "late" : "today"),
    dueLabel: (d) => waiting(d),
    itemAction: "לשאלון",
    listHref: "/admin/users",
    matrixLabel: "מחכים לאישור רופא",
    matrixNote: "אונליין, האימונים נעולים",
  },
  online_intake_unread: {
    icon: "checklist",
    section: "branch",
    title: (n) => plural(n, "שאלון קליטה אחד עוד לא נקרא", (c) => `${c} שאלוני קליטה עוד לא נקראו`),
    detail: (d) => `קוראים את התשובות לפני שבונים את השבוע הראשון, ומסמנים שנקרא. הראשון נשלח ${ago(d)}.`,
    tone: (d) => (d >= 3 ? "late" : "soon"),
    dueLabel: (d) => waiting(d),
    itemAction: "לשאלון",
    listHref: "/admin/users",
    matrixLabel: "שאלוני קליטה שלא נקראו",
    matrixNote: "אונליין",
  },
  online_week_unbuilt: {
    icon: "calendar",
    section: "branch",
    title: (n) => plural(n, "לשחקן אונליין אחד אין אימונים לשבוע הבא", (c) => `ל-${c} שחקני אונליין אין אימונים לשבוע הבא`),
    detail: () => "בונים את השבוע או מעתיקים את הקודם, ושולחים לשחקן שהשבוע מוכן.",
    // Friday is the last working day before the week starts: today from then.
    tone: (_o, soonest) => (soonest <= 2 ? "today" : "soon"),
    dueLabel: () => "עד ראשון",
    itemAction: "לבניית השבוע",
    listHref: "/admin/users",
    matrixLabel: "שבוע הבא לא בנוי",
    matrixNote: "אונליין, מיום חמישי",
  },
  online_week_missed: {
    icon: "dumbbell",
    section: "branch",
    title: (n) =>
      plural(n, "שחקן אונליין אחד לא ביצע אף אימון בשבוע שעבר", (c) => `${c} שחקני אונליין לא ביצעו אף אימון בשבוע שעבר`),
    detail: () => "האימונים נבנו ואף אחד לא סומן כבוצע. מתקשרים לבדוק מה קרה.",
    tone: () => "soon",
    dueLabel: () => null,
    itemAction: "לשחקן",
    listHref: "/admin/users",
    matrixLabel: "לא ביצעו את השבוע שעבר",
    matrixNote: "אונליין, עד שיסיימו אימון השבוע",
  },
  missing_birthdate: {
    icon: "user",
    section: "later",
    title: (n) => plural(n, "שחקן אחד בלי תאריך לידה", (c) => `${c} שחקנים בלי תאריך לידה`),
    detail: () => "בלי תאריך לידה אין קבוצת גיל, אין השוואה לבני הגיל ואין הצעות יעד.",
    tone: () => "later",
    dueLabel: () => null,
    itemAction: "לשחקן",
    listHref: "/admin/users",
    matrixLabel: "בלי תאריך לידה",
    matrixNote: "מתאמנים פעילים",
  },
};

/** Oldest first, then by name. */
export const byEntryDate = (a: SignalEntry, b: SignalEntry) =>
  a.date.localeCompare(b.date) || a.label.localeCompare(b.label, "he");

/** Entries of one key across the given branches, a person once even when in two branches. */
function mergedEntries(signals: readonly BranchSignal[], key: BranchSignalKey, branchIds: ReadonlySet<string>) {
  const byId = new Map<string, SignalEntry>();
  for (const signal of signals) {
    if (signal.key !== key || !branchIds.has(signal.branchId)) continue;
    for (const entry of signal.entries) if (!byId.has(entry.id)) byId.set(entry.id, entry);
  }
  return [...byId.values()].sort(byEntryDate);
}

/** One signal's task over its entries (at least one, sorted by `byEntryDate`). */
export function signalTask(key: BranchSignalKey, entries: readonly SignalEntry[], today: string): StaffTask {
  const spec = SIGNAL_SPECS[key];
  const days = entries.map((e) => daysBetween(e.date, today));
  const oldest = Math.max(...days);
  const soonest = Math.max(0, Math.min(...days.map((d) => -d)));
  const items: TaskItem[] = entries.map((e) => ({
    id: e.id,
    label: e.label,
    detail: e.detail,
    href: e.href,
    actionLabel: spec.itemAction,
  }));
  return {
    id: `branch:${key}`,
    source: key,
    section: spec.section,
    tone: spec.tone(oldest, soonest),
    dueLabel: spec.dueLabel(oldest, soonest),
    icon: spec.icon,
    title: spec.title(entries.length),
    // With one entry the line names it, since there is no list to open.
    detail:
      entries.length === 1
        ? `${[entries[0].label, entries[0].detail].filter(Boolean).join(", ").replace(/\.$/, "")}. ${spec.detail(oldest)}`
        : spec.detail(oldest),
    href: entries.length === 1 ? entries[0].href : spec.listHref,
    actionLabel: entries.length === 1 ? spec.itemAction : "לרשימה",
    // One entry is the task itself: its button opens it, so there is no list to show.
    items: entries.length === 1 ? [] : items,
    rank: -oldest,
  };
}

/** A branch manager's tasks: one per signal with entries in the branches they manage. */
export function branchSignalTasks(
  signals: readonly BranchSignal[],
  branchIds: readonly string[],
  today: string,
): StaffTask[] {
  const wanted = new Set(branchIds);
  return BRANCH_SIGNAL_KEYS.flatMap((key) => {
    const entries = mergedEntries(signals, key, wanted);
    return entries.length === 0 ? [] : [signalTask(key, entries, today)];
  });
}

export interface MatrixRow {
  readonly key: BranchSignalKey;
  readonly label: string;
  readonly note: string;
  readonly href: string;
  /** Entries per branch id, in the order of the branches given. */
  readonly counts: readonly number[];
}

/** The admin's table: a row per signal that has anything, a count per branch. */
export function signalMatrix(signals: readonly BranchSignal[], branchIds: readonly string[]): MatrixRow[] {
  return BRANCH_SIGNAL_KEYS.flatMap((key) => {
    const counts = branchIds.map((branchId) =>
      signals.filter((s) => s.key === key && s.branchId === branchId).reduce((n, s) => n + s.entries.length, 0),
    );
    if (counts.every((c) => c === 0)) return [];
    const spec = SIGNAL_SPECS[key];
    return [{ key, label: spec.matrixLabel, note: spec.matrixNote, href: spec.listHref, counts }];
  });
}
