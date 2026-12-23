/**
 * What the trainee page says about the leads a trainee came from. Pure.
 */
import { AGE_GROUPS, FREQUENCY_OPTIONS, TEAMS } from "@/lib/whatsapp/flow-constants";
import { fieldDate } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { wasRegisteredBefore } from "./rules";

/** A lead linked to the trainee, as it is read. */
export interface OriginLead {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly tabName: string;
  readonly ageGroup: string | null;
  readonly team: string | null;
  readonly frequency: string | null;
  readonly assignedTo: string | null;
  /** Who made each contact with the lead: the name typed there, else its author. */
  readonly contactReps: readonly (string | null)[];
}

/** One lead on the trainee page. What nobody filled in is empty, and not shown. */
export interface TraineeOrigin {
  readonly leadId: string;
  readonly name: string;
  /**
   * The leads page's tab. Not `leads.source`: it is "paid" unless somebody
   * changed it, on the staff's own call lists too.
   */
  readonly from: string;
  readonly day: string;
  readonly registeredBefore: boolean;
  readonly answers: readonly string[];
  readonly handledBy: readonly string[];
}

type Options = readonly { readonly id: string; readonly title: string }[];

const filled = (value: string | null): value is string => !!value?.trim();

/** The answer in words, or null; an answer of an older questionnaire stays as stored. */
function answer(label: string, options: Options, id: string | null): string | null {
  if (!filled(id)) return null;
  return label + (options.find((option) => option.id === id)?.title ?? id);
}

export function traineeOrigin(lead: OriginLead, accountCreatedAt: string): TraineeOrigin {
  return {
    leadId: lead.id,
    name: lead.name,
    from: lead.tabName,
    day: fieldDate(israelDateStr(lead.createdAt)) ?? "",
    registeredBefore: wasRegisteredBefore(accountCreatedAt, lead.createdAt),
    answers: [
      answer("גיל ", AGE_GROUPS, lead.ageGroup),
      answer("קבוצה: ", TEAMS, lead.team),
      answer("", FREQUENCY_OPTIONS, lead.frequency),
    ].filter(filled),
    handledBy: [...new Set([lead.assignedTo, ...lead.contactReps].filter(filled).map((name) => name.trim()))],
  };
}
