/**
 * Who is behind a WhatsApp number, for the staff screen: a trainee whose
 * login phone it is, a parent whose child lists it, a lead, else the name on
 * the WhatsApp profile, else the number itself. Pure.
 */
import { formatPhoneToLocal } from "@/lib/validations/common";
import { firstWord } from "@/lib/utils/profile";

export type ContactKind = "trainee" | "parent" | "lead" | "unknown";

/** A staff page of someone behind the number. */
export interface ContactPage {
  readonly label: string;
  readonly href: string;
}

export interface ContactLabel {
  readonly name: string;
  readonly kind: ContactKind;
  /** The number as staff dial it: 05X-... */
  readonly localPhone: string;
  /** The trainee's page, each of a parent's children, or the lead; none for an unknown number. */
  readonly pages: readonly ContactPage[];
}

export const CONTACT_KIND_LABELS: Record<ContactKind, string | null> = {
  trainee: "שחקן",
  parent: "הורה",
  lead: "ליד",
  unknown: null,
};

/** The matches of a set of numbers. Profiles store +972..., leads 972... as WhatsApp does. */
export interface PhoneMatches {
  readonly trainees: readonly { id: string; phone: string; full_name: string | null }[];
  readonly children: readonly { id: string; guardian_phone: string; full_name: string | null }[];
  readonly leads: readonly { id: string; phone: string; name: string | null; tabSlug: string | null }[];
  /** profile_branches of the trainees and children above. */
  readonly branchesByProfile: ReadonlyMap<string, readonly string[]>;
}

/** The numbers to look up for a WhatsApp id: as profiles store them, and as leads do. */
export const profilePhone = (waPhone: string) => `+${waPhone}`;

/** The trainees whose login phone is the number, and the children who list it as the parent's. */
export const traineesBehind = (plus: string, matches: PhoneMatches) => ({
  trainees: matches.trainees.filter((row) => row.phone === plus),
  children: matches.children.filter((row) => row.guardian_phone === plus),
});

/** The branches of the trainees behind the number: the trainee, or a parent's children. */
export function matchedBranches(waPhone: string, matches: PhoneMatches): string[] {
  const { trainees, children } = traineesBehind(profilePhone(waPhone), matches);
  return [...new Set([...trainees, ...children].flatMap((row) => matches.branchesByProfile.get(row.id) ?? []))];
}

const traineePage = (row: { id: string; full_name: string | null }): ContactPage => ({
  label: `לדף של ${firstWord(row.full_name) || "המתאמן"}`,
  href: `/admin/users/${row.id}`,
});

/** The leads page opens a lead only inside its own tab. */
function leadPage(lead: { id: string; tabSlug: string | null }): ContactPage {
  const params = new URLSearchParams({ ...(lead.tabSlug ? { tab: lead.tabSlug } : {}), lead: lead.id });
  return { label: "לדף הליד", href: `/admin/leads?${params.toString()}` };
}

export function contactLabel(waPhone: string, contactName: string | null, matches: PhoneMatches): ContactLabel {
  const plus = profilePhone(waPhone);
  const localPhone = formatPhoneToLocal(plus);
  const { trainees, children } = traineesBehind(plus, matches);

  const trainee = trainees.find((row) => row.full_name?.trim());
  if (trainee) return { localPhone, name: trainee.full_name!.trim(), kind: "trainee", pages: [traineePage(trainee)] };

  const named = children.filter((row) => firstWord(row.full_name) !== "");
  if (named.length > 0) {
    const names = named.map((row) => firstWord(row.full_name)).join(" ו");
    return { localPhone, name: `הורה של ${names}`, kind: "parent", pages: named.map(traineePage) };
  }

  const lead = matches.leads.find((row) => row.phone === waPhone && row.name?.trim());
  if (lead) return { localPhone, name: lead.name!.trim(), kind: "lead", pages: [leadPage(lead)] };

  return { localPhone, name: contactName?.trim() || localPhone, kind: "unknown", pages: [] };
}
