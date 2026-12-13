/**
 * Who is behind a WhatsApp number, for the staff screen: a trainee whose
 * login phone it is, a parent whose child lists it, a lead, else the name on
 * the WhatsApp profile, else the number itself. Pure.
 */
import { formatPhoneToLocal } from "@/lib/validations/common";
import { firstWord } from "@/lib/utils/profile";

export type ContactKind = "trainee" | "parent" | "lead" | "unknown";

export interface ContactLabel {
  readonly name: string;
  readonly kind: ContactKind;
  /** The number as staff dial it: 05X-... */
  readonly localPhone: string;
}

export const CONTACT_KIND_LABELS: Record<ContactKind, string | null> = {
  trainee: "שחקן",
  parent: "הורה",
  lead: "ליד",
  unknown: null,
};

/** The matches of a set of numbers. Profiles store +972..., leads 972... as WhatsApp does. */
export interface PhoneMatches {
  readonly trainees: readonly { phone: string; full_name: string | null }[];
  readonly children: readonly { guardian_phone: string; full_name: string | null }[];
  readonly leads: readonly { phone: string; name: string | null }[];
}

/** The numbers to look up for a WhatsApp id: as profiles store them, and as leads do. */
export const profilePhone = (waPhone: string) => `+${waPhone}`;

export function contactLabel(waPhone: string, contactName: string | null, matches: PhoneMatches): ContactLabel {
  const localPhone = formatPhoneToLocal(profilePhone(waPhone));
  const trainee = matches.trainees.find((row) => row.phone === profilePhone(waPhone) && row.full_name?.trim());
  if (trainee) return { name: trainee.full_name!.trim(), kind: "trainee", localPhone };

  const children = matches.children
    .filter((row) => row.guardian_phone === profilePhone(waPhone))
    .map((row) => firstWord(row.full_name))
    .filter((name) => name !== "");
  if (children.length > 0) return { name: `הורה של ${children.join(" ו")}`, kind: "parent", localPhone };

  const lead = matches.leads.find((row) => row.phone === waPhone && row.name?.trim());
  if (lead) return { name: lead.name!.trim(), kind: "lead", localPhone };

  return { name: contactName?.trim() || localPhone, kind: "unknown", localPhone };
}
