import { israelDateStr } from "@/lib/utils/israel-time";
import { startOfWeek } from "@/lib/utils/schedule-week";
import { leadPhoneSearchFragment } from "@/lib/validations/leads";
import { LEAD_STATUSES, LEAD_UNASSIGNED_VALUE, type Lead, type LeadStatus } from "@/types/leads";

/** The value of a filter that filters nothing. */
export const LEAD_FILTER_ALL = "all";

export interface LeadFilters {
  search: string;
  haifa: boolean;
  /** A team of the WhatsApp questionnaire. */
  team: string;
  /** Whether the WhatsApp questionnaire was filled. */
  flow: string;
  /** A trainer's id, LEAD_UNASSIGNED_VALUE or all. */
  trainer: string;
}

/** The lead filled the WhatsApp questionnaire. */
export const hasQuestionnaire = (lead: Pick<Lead, "flow_age_group">) => lead.flow_age_group !== null;

function matchesSearch(lead: Lead, search: string): boolean {
  if (!search) return true;
  if (lead.name.toLowerCase().includes(search.toLowerCase())) return true;
  // Phones are stored as 972xxxxxxxxx; match a digits-only fragment of the
  // typed number ("050-1234567" becomes "501234567") against the stored value.
  return (lead.phone ?? "").includes(leadPhoneSearchFragment(search) || search);
}

function matchesTrainer(lead: Lead, trainer: string): boolean {
  if (trainer === LEAD_FILTER_ALL) return true;
  if (trainer === LEAD_UNASSIGNED_VALUE) return !lead.assigned_trainer_id;
  return lead.assigned_trainer_id === trainer;
}

/** The leads every filter but the status lets through; the status pills count these. */
export function filterLeads(leads: readonly Lead[], filters: LeadFilters): Lead[] {
  const { search, haifa, team, flow, trainer } = filters;
  return leads.filter(
    (lead) =>
      matchesSearch(lead, search.trim()) &&
      (!haifa || lead.is_from_haifa) &&
      (team === LEAD_FILTER_ALL || lead.flow_team === team) &&
      (flow === LEAD_FILTER_ALL || hasQuestionnaire(lead) === (flow === "complete")) &&
      matchesTrainer(lead, trainer),
  );
}

export function countByStatus(leads: readonly Pick<Lead, "status">[]): Record<LeadStatus, number> {
  const count = (status: LeadStatus) => leads.filter((lead) => lead.status === status).length;
  return Object.fromEntries(LEAD_STATUSES.map((status) => [status, count(status)])) as Record<LeadStatus, number>;
}

export interface LeadTabStats {
  /** Since Sunday, by the Israel day. */
  newThisWeek: number;
  /** Closed out of all, a percentage with up to two digits after the point. */
  conversion: number;
  revenue: number;
}

export function leadTabStats(
  leads: readonly Pick<Lead, "status" | "created_at" | "total_payment">[],
  today: string,
): LeadTabStats {
  const weekStart = startOfWeek(today);
  const closed = leads.filter((lead) => lead.status === "closed").length;
  return {
    newThisWeek: leads.filter((lead) => israelDateStr(lead.created_at) >= weekStart).length,
    conversion: leads.length === 0 ? 0 : Math.round((closed / leads.length) * 10000) / 100,
    revenue: leads.reduce((sum, lead) => sum + (lead.total_payment ?? 0), 0),
  };
}

/** What a lead's row says under the name: "מכבי חיפה · 2014". */
export function leadAbout(lead: Pick<Lead, "club" | "birth_year">): string {
  return [lead.club || "בלי מועדון", lead.birth_year].filter(Boolean).join(" · ");
}

/** What the lead pays, shown under its status; null when nothing is recorded. */
export function leadAmount(lead: Pick<Lead, "payment" | "total_payment">): number | null {
  return lead.total_payment || lead.payment || null;
}
