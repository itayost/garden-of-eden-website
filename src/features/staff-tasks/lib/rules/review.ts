import { daysBetween, shortDate } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { StaffTask } from "../types";
import { dayName, israelClock } from "./personal";

/**
 * Work that waits for an admin's decision. Pure.
 */

export interface DoneTaskRow {
  readonly id: string;
  readonly title: string;
  readonly completed_at: string;
  readonly completed_by_name: string | null;
  readonly completion_note: string | null;
}

export function doneTasksTask(rows: readonly DoneTaskRow[], today: string): StaffTask[] {
  if (rows.length === 0) return [];
  const sorted = [...rows].sort((a, b) => a.completed_at.localeCompare(b.completed_at));
  const oldestDay = israelDateStr(sorted[0].completed_at);
  const withNote = sorted.filter((r) => (r.completion_note ?? "").trim() !== "").length;
  return [
    {
      id: "review:done_tasks",
      source: "done_tasks",
      section: "review",
      tone: "soon",
      dueLabel: dayName(oldestDay, today) === "היום" ? "מהיום" : `מ${dayName(oldestDay, today)}`,
      icon: "checklist",
      title: sorted.length === 1 ? `משימה שנסגרה מחכה לבדיקה: ${sorted[0].title}` : `${sorted.length} משימות שנסגרו מחכות לבדיקה`,
      detail:
        withNote === 0 ? "המאמנים סגרו אותן בלי הערה." : withNote === 1 ? "אחת עם הערה." : `${withNote} עם הערה.`,
      href: "/admin/tasks",
      actionLabel: "לבדיקה",
      items:
        sorted.length === 1
          ? []
          : sorted.map((r) => ({
              id: r.id,
              label: r.title,
              detail: r.completed_by_name ? `נסגרה על ידי ${r.completed_by_name}` : null,
              href: "/admin/tasks",
              actionLabel: "לבדיקה",
            })),
      rank: -daysBetween(oldestDay, today),
    },
  ];
}

export interface ChangeRequestRow {
  readonly id: string;
  readonly trainer_name: string;
  readonly created_at: string;
  readonly requested_start_time: string;
  readonly requested_end_time: string;
}

export function changeRequestsTask(rows: readonly ChangeRequestRow[], today: string): StaffTask[] {
  if (rows.length === 0) return [];
  const sorted = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const oldestDay = israelDateStr(sorted[0].created_at);
  const waited = daysBetween(oldestDay, today);
  const describe = (r: ChangeRequestRow) =>
    `${dayName(israelDateStr(r.requested_start_time), today)}, ${israelClock(r.requested_start_time)} עד ${israelClock(r.requested_end_time)}`;
  return [
    {
      id: "review:shift_requests",
      source: "shift_requests",
      section: "review",
      tone: waited >= 3 ? "late" : "soon",
      dueLabel: waited <= 0 ? "מהיום" : waited === 1 ? "ממתין יום" : `ממתין ${waited} ימים`,
      icon: "clock",
      title:
        sorted.length === 1 ? `בקשת תיקון שעות מ${sorted[0].trainer_name}` : `${sorted.length} בקשות לתיקון שעות`,
      detail: sorted.length === 1 ? describe(sorted[0]) : "המאמן מחכה לאישור כדי שהשעות ייכנסו לדוח.",
      href: "/admin/shifts",
      actionLabel: "אשר או דחה",
      items:
        sorted.length === 1
          ? []
          : sorted.map((r) => ({
              id: r.id,
              label: r.trainer_name,
              detail: describe(r),
              href: "/admin/shifts",
              actionLabel: "לבקשה",
            })),
      rank: -waited,
    },
  ];
}

export interface ChargingOrderRow {
  readonly id: string;
  readonly child_name: string | null;
  readonly updated_at: string;
}

/** A card payment Pelecard has not confirmed: money may have moved, so it is late at once. */
export function chargingOrdersTask(rows: readonly ChargingOrderRow[], now: Date): StaffTask[] {
  if (rows.length === 0) return [];
  const sorted = [...rows].sort((a, b) => a.updated_at.localeCompare(b.updated_at));
  const hours = Math.max(0, Math.floor((now.getTime() - Date.parse(sorted[0].updated_at)) / 3_600_000));
  const label = (r: ChargingOrderRow) => r.child_name ?? "הזמנה בלי שם";
  return [
    {
      id: "review:charging_orders",
      source: "charging_orders",
      section: "review",
      tone: "late",
      dueLabel: hours < 1 ? "פחות משעה" : hours === 1 ? "כבר שעה" : hours < 48 ? `כבר ${hours} שעות` : `מ-${shortDate(israelDateStr(sorted[0].updated_at))}`,
      icon: "card",
      title: sorted.length === 1 ? `תשלום בכרטיס תקוע בבדיקה: ${label(sorted[0])}` : `${sorted.length} תשלומים בכרטיס תקועים בבדיקה`,
      detail: "פלאקארד עוד לא אישר את החיוב. בודקים מול פלאקארד מעמוד ההזמנות.",
      href: "/admin/orders",
      actionLabel: "בדיקה מול פלאקארד",
      items:
        sorted.length === 1
          ? []
          : sorted.map((r) => ({ id: r.id, label: label(r), detail: null, href: "/admin/orders", actionLabel: "פתח" })),
      // Ranked in days like the other review tasks, so hours do not outweigh them.
      rank: -Math.floor(hours / 24),
    },
  ];
}
