/**
 * What the leads page says about a lead's trainees, and whom it offers when
 * no phone matched. Pure. Who is linked is the database's rule
 * (`link_leads_by_phone`), not one here.
 */
import { fieldDate } from "@/lib/utils/iso-date";

const DAY_MS = 86_400_000;
/** An account opened by staff may come a little before the lead was typed in. */
const SUGGEST_DAYS_BEFORE = 3;
const SUGGEST_DAYS_AFTER = 45;
const MIN_SEARCH_LENGTH = 2;

/** A trainee linked to a lead, as the leads page shows them. */
export interface LinkedTrainee {
  readonly profileId: string;
  readonly name: string;
  readonly branches: readonly string[];
  /** Staff chose the link; otherwise the phone made it. */
  readonly byStaff: boolean;
  /** What only staff of the trainee's branch may see; null for the others. */
  readonly details: { readonly registeredBefore: boolean; readonly paid: string } | null;
}

/** A trainee staff may link to the lead. */
export interface TraineeChoice {
  readonly profileId: string;
  readonly name: string;
  readonly branches: readonly string[];
}

export interface Account {
  readonly id: string;
  readonly name: string | null;
  readonly createdAt: string;
}

/** Whether the trainee was registered before the lead came, so the lead did not bring them. */
export function wasRegisteredBefore(accountCreatedAt: string, leadCreatedAt: string): boolean {
  return Date.parse(accountCreatedAt) < Date.parse(leadCreatedAt);
}

/** Everything after the first word, one space between words; "" for a first name alone. */
function familyName(name: string | null): string {
  return (name ?? "").trim().split(/\s+/).slice(1).join(" ");
}

/**
 * Accounts that may be the lead's child: the same family name, registered
 * around the time of the lead, the closest first. Only ever offered to staff.
 * Every match, not the first few: the caller drops other branches first.
 */
export function suggestTrainees<T extends Account>(lead: { name: string; createdAt: string }, accounts: readonly T[]): T[] {
  const family = familyName(lead.name);
  if (family.length < MIN_SEARCH_LENGTH) return [];
  const leadAt = Date.parse(lead.createdAt);
  const daysAfter = (account: Account) => (Date.parse(account.createdAt) - leadAt) / DAY_MS;
  return accounts
    .filter((account) => {
      const days = daysAfter(account);
      return familyName(account.name) === family && days >= -SUGGEST_DAYS_BEFORE && days <= SUGGEST_DAYS_AFTER;
    })
    .sort((a, b) => Math.abs(daysAfter(a)) - Math.abs(daysAfter(b)));
}

/** The days an account must have opened in to be suggested. */
export function suggestionWindow(leadCreatedAt: string): { from: string; to: string } {
  const at = Date.parse(leadCreatedAt);
  return {
    from: new Date(at - SUGGEST_DAYS_BEFORE * DAY_MS).toISOString(),
    to: new Date(at + SUGGEST_DAYS_AFTER * DAY_MS).toISOString(),
  };
}

/** Whether the trainee paid. חיפה sells in Arbox, which gives the fact and no day. */
export function paidLabel({ paidOn, arboxPaid }: { paidOn: string | null; arboxPaid: boolean }): string {
  const day = paidOn ? fieldDate(paidOn) : null;
  if (day) return `תשלום אחרון ${day}`;
  return arboxPaid ? "קנה מנוי ב-Arbox" : "אין תשלום";
}

/** What staff typed, safe inside an ilike pattern; null when too short to search. */
export function nameSearchTerm(typed: string): string | null {
  const term = typed.replace(/[%_\\*]/g, "").trim();
  return term.length >= MIN_SEARCH_LENGTH ? term : null;
}
