/**
 * A new lead the bot recorded waits for staff (owner, 2026-12-16): the turn
 * that recorded it ends in a handoff, so the conversation shows on the staff
 * chat screen and board until someone calls the family and marks it handled.
 * Pure.
 */
import { LANDING_BRANCHES, type LandingBranchKey } from "@/lib/branches/landing-branches";

/** What create_lead recorded in this turn. */
export interface NewLead {
  readonly name: string;
  readonly branch: LandingBranchKey;
  readonly birthYear: number | null;
}

export const LEAD_HANDOFF_REASON = "ליד חדש מהבוט";

/** The handoff's summary line: name, branch, birth year when given. */
export function leadHandoffSummary(lead: NewLead): string {
  const branch = LANDING_BRANCHES.find((b) => b.key === lead.branch)?.nameHe ?? lead.branch;
  return [lead.name, branch, lead.birthYear ? `שנת לידה ${lead.birthYear}` : null].filter(Boolean).join(", ");
}
