import { daysBetween, shortDate, shortDateIn } from "@/lib/utils/iso-date";
import type { PlanStatus } from "@/types/plans";
import type { AdminPlanRow } from "./actions/admin-plans";

/** A Plan waiting behind the one the list names. */
export interface NextPlan {
  name: string;
  /** The latest day it starts; sooner when the Card ahead of it runs out. */
  startsOn: string;
}

/** What the acts on a Plan need to know about it, on every screen that offers them. */
export type PlanActsRow = Pick<AdminPlanRow, "traineeName"> & {
  plan: Pick<AdminPlanRow["plan"], "id" | "kind" | "status" | "ended_on" | "ends_on" | "sessions_total" | "freezes">;
  shown: Pick<AdminPlanRow["shown"], "expiresOn">;
  product: Pick<AdminPlanRow["product"], "name_he">;
};

/** One trainee on the plans screen: the plan it names and what waits behind it, without the roster rows under it. */
export type PlanListRow = PlanActsRow &
  Pick<
    AdminPlanRow,
    | "status"
    | "endsOn"
    | "guardianName"
    | "guardianPhone"
    | "agreementId"
    | "agreementSigned"
    | "orderDocumentUrl"
    | "receivedByName"
  > & {
    profileId: string;
    shown: Pick<AdminPlanRow["shown"], "startsOn" | "endsOn" | "expiresOn" | "used" | "booked" | "sessionsLeft">;
    plan: Pick<AdminPlanRow["plan"], "source" | "note">;
    /** Sessions left on the whole queue. */
    queueSessionsLeft: number | null;
    frozen: AdminPlanRow["queue"]["frozen"];
    next: NextPlan | null;
    /** The viewer may change this plan. */
    managed: boolean;
  };

export function toPlanListRow(row: AdminPlanRow, managed: boolean): PlanListRow {
  const { plan, shown, queue } = row;
  const behind = queue.ahead.find((entry) => entry !== shown && entry.startsOn >= shown.startsOn);
  return {
    profileId: plan.profile_id,
    traineeName: row.traineeName,
    guardianName: row.guardianName,
    guardianPhone: row.guardianPhone,
    plan: {
      id: plan.id,
      kind: plan.kind,
      status: plan.status,
      ended_on: plan.ended_on,
      ends_on: plan.ends_on,
      sessions_total: plan.sessions_total,
      freezes: plan.freezes,
      source: plan.source,
      note: plan.note,
    },
    shown: {
      startsOn: shown.startsOn,
      endsOn: shown.endsOn,
      expiresOn: shown.expiresOn,
      used: shown.used,
      booked: shown.booked,
      sessionsLeft: shown.sessionsLeft,
    },
    product: { name_he: row.product.name_he },
    status: row.status,
    endsOn: row.endsOn,
    queueSessionsLeft: row.sessionsLeft,
    frozen: queue.frozen,
    next: behind ? { name: behind.plan.product?.name_he ?? "מסלול", startsOn: behind.startsOn } : null,
    agreementId: row.agreementId,
    agreementSigned: row.agreementSigned,
    orderDocumentUrl: row.orderDocumentUrl,
    receivedByName: row.receivedByName,
    managed,
  };
}

const RANK: Record<PlanStatus, number> = { ending_soon: 0, active: 1, expired: 2, cancelled: 3 };

/** Who needs a call first: ending soonest on top, then those that ended, the latest first. */
export function sortPlanList<R extends Pick<PlanListRow, "status" | "endsOn">>(rows: readonly R[]): R[] {
  return [...rows].sort((a, b) => {
    const byStatus = RANK[a.status] - RANK[b.status];
    if (byStatus !== 0) return byStatus;
    const byEnd = a.endsOn.localeCompare(b.endsOn);
    return RANK[a.status] < RANK.expired ? byEnd : -byEnd;
  });
}

/** Every word of the search is in the trainee's or the parent's name. */
export function searchPlanList<R extends Pick<PlanListRow, "traineeName" | "guardianName">>(
  rows: readonly R[],
  search: string,
): R[] {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...rows];
  return rows.filter(({ traineeName, guardianName }) => {
    const names = `${traineeName} ${guardianName ?? ""}`.toLowerCase();
    return words.every((word) => names.includes(word));
  });
}

export function countPlansByStatus(rows: readonly Pick<PlanListRow, "status">[]): Record<PlanStatus, number> {
  const count = (status: PlanStatus) => rows.filter((row) => row.status === status).length;
  return {
    ending_soon: count("ending_soon"),
    active: count("active"),
    expired: count("expired"),
    cancelled: count("cancelled"),
  };
}

export interface PlanMark {
  text: string;
  tone: "neutral" | "attention" | "danger";
}

/** What is out of the ordinary about a plan, worst first; an ordinary running plan has nothing to say. */
export function planMarks(row: Pick<PlanListRow, "status" | "frozen" | "agreementId" | "agreementSigned">): PlanMark[] {
  const { status, frozen } = row;
  return [
    ...(frozen ? [{ text: frozenText(frozen), tone: "neutral" as const }] : []),
    ...(!frozen && status === "ending_soon" ? [{ text: "מסתיים בקרוב", tone: "attention" as const }] : []),
    ...(status === "expired" ? [{ text: "פג תוקף", tone: "danger" as const }] : []),
    ...(status === "cancelled" ? [{ text: "בוטל", tone: "neutral" as const }] : []),
    ...(row.agreementId && !row.agreementSigned ? [{ text: "הסכם לא נחתם", tone: "attention" as const }] : []),
  ];
}

const frozenText = ({ startsOn, endsOn }: { startsOn: string; endsOn: string | null }) =>
  endsOn === null ? `מוקפא מ-${shortDate(startsOn)}` : `מוקפא עד ${shortDate(endsOn)}`;

function daysAgo(days: number): string {
  if (days <= 0) return "הסתיים היום";
  if (days === 1) return "אתמול";
  if (days === 2) return "לפני יומיים";
  if (days < 7) return `לפני ${days} ימים`;
  const weeks = Math.floor(days / 7);
  if (weeks > 8) return `לפני ${Math.floor(days / 30)} חודשים`;
  return weeks === 1 ? "לפני שבוע" : weeks === 2 ? "לפני שבועיים" : `לפני ${weeks} שבועות`;
}

const daysAhead = (days: number) =>
  days === 0 ? "מסתיים היום" : days === 1 ? "מסתיים מחר" : days === 2 ? "עוד יומיים" : `עוד ${days} ימים`;

/** The small line under a plan's last day; null when the day says it all. */
export function planNote(
  row: Pick<PlanListRow, "status" | "endsOn" | "next" | "queueSessionsLeft"> & { shown: Pick<PlanListRow["shown"], "startsOn"> },
  today: string,
): string | null {
  if (row.next) return `אחריו: ${row.next.name}, מ-${shortDateIn(row.next.startsOn, today)}`;
  if (row.status === "expired") return daysAgo(daysBetween(row.endsOn, today));
  if (row.shown.startsOn > today) return `מתחיל ב-${shortDateIn(row.shown.startsOn, today)}`;
  if (row.status !== "ending_soon") return null;
  const days = daysBetween(today, row.endsOn);
  if (row.queueSessionsLeft === null || days <= 3) return daysAhead(days);
  return row.queueSessionsLeft === 1 ? "אימון אחרון" : "כל האימונים כבר ביומן";
}

/** The Plan behind the shown one, in a sentence: what starts, when, and what they add up to. */
export function nextPlanText(
  { next, shown, queueSessionsLeft }: Pick<PlanListRow, "next" | "queueSessionsLeft"> & { shown: Pick<PlanListRow["shown"], "sessionsLeft"> },
  today: string,
): string | null {
  if (!next) return null;
  const day = shortDateIn(next.startsOn, today);
  const when = shown.sessionsLeft === null ? `מתחיל ב-${day}` : `מתחיל כשהאימונים ייגמרו, לכל המאוחר ב-${day}`;
  const together =
    shown.sessionsLeft !== null && queueSessionsLeft !== null && queueSessionsLeft > shown.sessionsLeft
      ? ` ביחד נותרו ${queueSessionsLeft}.`
      : "";
  return `אחריו: ${next.name}, ${when}.${together}`;
}
