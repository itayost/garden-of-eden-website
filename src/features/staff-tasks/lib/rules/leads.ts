import { addDays, daysBetween } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { OPEN_LEAD_STATUSES } from "@/types/leads";
import type { StaffTask, TaskItem } from "../types";
import { ago, waiting as waitingLabel } from "./branch-signals";

/**
 * Leads waiting for a call. Pure.
 *
 * Hot: the lead answered the WhatsApp questionnaire after the last time
 * anyone talked to them. New: came in this week and nobody talked to them
 * yet. A WhatsApp the system sent (message_sent) is not talking to them. A
 * lead with a reminder to call back is in neither (rules/callbacks.ts).
 *
 * A trainer gets only the leads assigned to them (Itay, 2026-12-04: the
 * leads page still shows them every lead). An admin gets every lead.
 */

/** A lead is new for this many days after it came in. */
export const NEW_LEAD_DAYS = 7;

const OPEN_STATUSES = new Set<string>(OPEN_LEAD_STATUSES);

export interface LeadRow {
  readonly id: string;
  readonly name: string;
  readonly phone: string | null;
  readonly status: string;
  readonly assigned_trainer_id: string | null;
  readonly created_at: string;
  /** The leads page shows one tab at a time, so the link names it. */
  readonly tab_slug: string | null;
  /** The day staff promised to call back; the callbacks task shows such a lead, so these two leave it out. */
  readonly callback_on: string | null;
}

export interface LeadContactRow {
  readonly lead_id: string;
  readonly contact_type: string;
  readonly created_at: string;
}

export interface LeadFlowRow {
  readonly lead_id: string;
  readonly created_at: string;
  readonly is_complete: boolean;
}

export interface WaitingLead {
  readonly id: string;
  readonly name: string;
  readonly phone: string | null;
  readonly tabSlug: string | null;
  /** Answered the questionnaire, or came in. */
  readonly since: string;
}

export interface WaitingLeads {
  readonly hot: readonly WaitingLead[];
  readonly fresh: readonly WaitingLead[];
}

export function waitingLeads(
  leads: readonly LeadRow[],
  contacts: readonly LeadContactRow[],
  flows: readonly LeadFlowRow[],
  today: string,
): WaitingLeads {
  const lastTalk = new Map<string, string>();
  for (const c of contacts) {
    if (c.contact_type === "message_sent") continue;
    const prev = lastTalk.get(c.lead_id);
    if (prev === undefined || c.created_at > prev) lastTalk.set(c.lead_id, c.created_at);
  }
  const lastAnswer = new Map<string, string>();
  for (const f of flows) {
    if (!f.is_complete) continue;
    const prev = lastAnswer.get(f.lead_id);
    if (prev === undefined || f.created_at > prev) lastAnswer.set(f.lead_id, f.created_at);
  }

  const newFrom = addDays(today, -(NEW_LEAD_DAYS - 1));
  const hot: WaitingLead[] = [];
  const fresh: WaitingLead[] = [];
  for (const lead of leads) {
    if (!OPEN_STATUSES.has(lead.status) || lead.callback_on !== null) continue;
    const talked = lastTalk.get(lead.id);
    const answered = lastAnswer.get(lead.id);
    if (answered !== undefined && (talked === undefined || answered > talked)) {
      hot.push({ id: lead.id, name: lead.name, phone: lead.phone, tabSlug: lead.tab_slug, since: answered });
    } else if (talked === undefined && lead.status === "new" && israelDateStr(lead.created_at) >= newFrom) {
      fresh.push({ id: lead.id, name: lead.name, phone: lead.phone, tabSlug: lead.tab_slug, since: lead.created_at });
    }
  }
  const oldestFirst = (a: WaitingLead, b: WaitingLead) => a.since.localeCompare(b.since);
  return { hot: hot.sort(oldestFirst), fresh: fresh.sort(oldestFirst) };
}

export function leadHref(lead: Pick<WaitingLead, "name" | "phone" | "tabSlug">): string {
  const params = new URLSearchParams();
  if (lead.tabSlug) params.set("tab", lead.tabSlug);
  params.set("q", lead.phone ?? lead.name);
  return `/admin/leads?${params.toString()}`;
}

const ageLabel = (since: string, today: string) => ago(daysBetween(israelDateStr(since), today));

function leadItems(leads: readonly WaitingLead[], today: string): TaskItem[] {
  return leads.map((lead) => ({
    id: lead.id,
    label: lead.name,
    detail: ageLabel(lead.since, today),
    href: leadHref(lead),
    actionLabel: "לליד",
  }));
}

/** At most two tasks: hot leads first, then this week's leads nobody called. */
export function leadTasks(waiting: WaitingLeads, today: string, section: "mine" | "review"): StaffTask[] {
  const tasks: StaffTask[] = [];
  const oldestDays = (list: readonly WaitingLead[]) => daysBetween(israelDateStr(list[0].since), today);
  if (waiting.hot.length > 0) {
    const n = waiting.hot.length;
    const days = oldestDays(waiting.hot);
    tasks.push({
      id: `${section}:leads_hot`,
      source: "leads_hot",
      section,
      tone: days >= 1 ? "late" : "today",
      dueLabel: waitingLabel(days),
      icon: "lead",
      title: n === 1 ? `${waiting.hot[0].name} ענה לשאלון בוואטסאפ ולא קיבל שיחה` : `${n} לידים ענו לשאלון בוואטסאפ ולא קיבלו שיחה`,
      detail: "ענו על גיל, קבוצה ותדירות. אלה הלידים הכי חמים שיש.",
      href: leadHref(waiting.hot[0]),
      actionLabel: n === 1 ? "התקשר" : "התקשר לראשון",
      items: n === 1 ? [] : leadItems(waiting.hot, today),
      rank: -days,
    });
  }
  if (waiting.fresh.length > 0) {
    const n = waiting.fresh.length;
    const days = oldestDays(waiting.fresh);
    tasks.push({
      id: `${section}:leads_new`,
      source: "leads_new",
      section,
      tone: days >= 2 ? "late" : "soon",
      dueLabel: waitingLabel(days),
      icon: "lead",
      title: n === 1 ? `ליד חדש בלי שיחה ראשונה: ${waiting.fresh[0].name}` : `${n} לידים מהשבוע בלי שיחה ראשונה`,
      detail: "נכנסו בשבעת הימים האחרונים ואף אחד עוד לא דיבר איתם.",
      href: n === 1 ? leadHref(waiting.fresh[0]) : "/admin/leads?status=new",
      actionLabel: n === 1 ? "התקשר" : "ללידים",
      items: n === 1 ? [] : leadItems(waiting.fresh, today),
      rank: -days,
    });
  }
  return tasks;
}
