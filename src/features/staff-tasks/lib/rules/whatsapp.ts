import { groupBy } from "@/lib/utils/collections";
import { daysBetween } from "@/lib/utils/iso-date";
import type { StaffTask } from "../types";
import { SIGNAL_SPECS, waiting, type BranchSignal } from "./branch-signals";

/**
 * WhatsApp conversations waiting for staff on the system's number. One with
 * a branch is a branch signal (its manager's task, a cell of the admin's
 * table); one with no branch yet goes to the admins as their own task. Pure.
 */

export interface WaitingConversation {
  readonly id: string;
  readonly name: string;
  readonly branchId: string | null;
  /** The last message, as the list shows it. */
  readonly preview: string;
  /** The Israel day it waits since, YYYY-MM-DD. */
  readonly since: string;
}

export const conversationHref = (id: string) => `/admin/whatsapp?c=${id}`;
const PREVIEW_CHARS = 80;
const shortPreview = (text: string) => {
  const chars = Array.from(text);
  return chars.length > PREVIEW_CHARS ? `${chars.slice(0, PREVIEW_CHARS).join("")}...` : text;
};

const entryOf = (c: WaitingConversation) => ({
  id: c.id,
  label: c.name,
  detail: shortPreview(c.preview),
  href: conversationHref(c.id),
  date: c.since,
});

export function whatsappSignals(conversations: readonly WaitingConversation[]): BranchSignal[] {
  const withBranch = conversations.flatMap((c) => (c.branchId === null ? [] : [{ ...c, branchId: c.branchId }]));
  return [...groupBy(withBranch, (c) => c.branchId)].map(([branchId, group]) => ({
    key: "whatsapp_waiting",
    branchId,
    entries: group.map(entryOf),
  }));
}

/** The admins' task for waiting conversations no branch is known for yet (new leads). */
export function unassignedWhatsappTask(conversations: readonly WaitingConversation[], today: string): StaffTask[] {
  const entries = conversations
    .filter((c) => c.branchId === null)
    .map(entryOf)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (entries.length === 0) return [];
  const spec = SIGNAL_SPECS.whatsapp_waiting;
  const oldest = Math.max(...entries.map((e) => daysBetween(e.date, today)));
  const one = entries.length === 1;
  return [
    {
      id: "whatsapp:unassigned",
      source: "whatsapp_waiting",
      section: "mine",
      tone: spec.tone(oldest, 0),
      dueLabel: waiting(oldest),
      icon: spec.icon,
      title: spec.title(entries.length),
      detail: one ? `${entries[0].label}: ${entries[0].detail}` : "שיחות שעוד לא ידוע לאיזה סניף הן שייכות. עונים ממסך השיחות ומסמנים טופל.",
      href: one ? entries[0].href : spec.listHref,
      actionLabel: one ? spec.itemAction : "לרשימה",
      items: one ? [] : entries.map((e) => ({ ...e, actionLabel: spec.itemAction })),
      rank: -oldest,
    },
  ];
}
