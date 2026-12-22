/**
 * Reads one answer sheet of a Meta form into the columns of the leads page.
 * Pure. The forms are made by whoever runs the ads and change often, so
 * nothing here knows a form by its id: questions are told apart by their type
 * and words, and an answer to a question we do not know is kept as text.
 */
import { normalizeLeadPhone } from "@/lib/validations/leads";

export interface MetaQuestion {
  /** The name the answer carries in the lead. */
  key: string;
  type: string;
  label?: string;
  options?: { key: string; value: string }[];
}

export interface MetaForm {
  id: string;
  name?: string;
  questions?: MetaQuestion[];
}

export interface MetaLead {
  id: string;
  created_time: string;
  field_data?: { name: string; values?: string[] }[];
  ad_id?: string;
  ad_name?: string;
  adset_id?: string;
  adset_name?: string;
  campaign_id?: string;
  campaign_name?: string;
  platform?: string;
  is_organic?: boolean;
}

export interface ReadLead {
  name: string;
  /** 972XXXXXXXXX, or null when what the family typed is not an Israeli mobile. */
  phone: string | null;
  isFromHaifa: boolean;
  preferredLocation: string | null;
  birthYear: number | null;
  additionalInfo: string | null;
}

/** The leads tab a form's leads go to, the same one its sheet tab goes to. */
export type LeadTarget = { slug: string } | { tabName: string };

const HAIFA = "חיפה";
const KIRYAT_ATA = "קריית אתא";
/** The leads tab of the two-branch campaign, spelled as its sheet tab is. */
const TWO_BRANCH_TAB = "קרית אתא";
const NO_NAME = "ללא שם";
const MAX_NAME = 100;
const MAX_LOCATION = 50;
const MAX_INFO = 2000;

const optionValues = (question: MetaQuestion) => (question.options ?? []).map((option) => option.value.trim());

/** "Which branch suits you?": a choice that offers both branches. */
function asksBranch(question: MetaQuestion): boolean {
  const values = optionValues(question);
  return values.includes(HAIFA) && values.includes(KIRYAT_ATA);
}

/** "We are in Haifa, does that suit you?": a yes or no about Haifa. */
function asksHaifa(question: MetaQuestion): boolean {
  return (question.label ?? "").includes(HAIFA) && optionValues(question).includes("כן");
}

const asksBirthYear = (question: MetaQuestion) => /שנתון|גיל/.test(question.label ?? "");

export function leadTarget(form: MetaForm): LeadTarget {
  if (form.name?.includes("שוערים")) return { slug: "goalkeepers" };
  if (form.questions?.some(asksBranch)) return { tabName: TWO_BRANCH_TAB };
  return { slug: "paid" };
}

/** Meta's own test leads carry "<test lead: dummy data for ...>" as answers. */
export function isTestLead(lead: MetaLead): boolean {
  return (lead.field_data ?? []).some((field) => field.values?.some((value) => value.startsWith("<test lead:")));
}

/**
 * The birth year in an answer: the first year in it ("2016"), else a lone age
 * ("9"). A range ("6-12") or a year the leads table refuses gives none. The
 * same rule as the sheet's script.
 */
export function birthYearFrom(answer: string, thisYear: number): number | null {
  const year = answer.match(/(?:19|20)\d{2}/)?.[0];
  const age = answer.trim().match(/^\d{1,2}$/)?.[0];
  const found = year ? Number(year) : age ? thisYear - Number(age) : null;
  return found !== null && found >= 1990 && found <= 2030 ? found : null;
}

const cut = (text: string, max: number) => Array.from(text.replace(/\u0000/g, "").trim()).slice(0, max).join("");

export function readMetaLead(lead: MetaLead, form: MetaForm, thisYear: number): ReadLead {
  const questions = new Map((form.questions ?? []).map((question) => [question.key, question]));
  const answers = (lead.field_data ?? []).flatMap((field) => {
    const question = questions.get(field.name) ?? { key: field.name, type: "CUSTOM", label: field.name };
    // A choice arrives as its option's key ("kiryat_ata"), not its words.
    const words = (field.values ?? []).map(
      (value) => question.options?.find((option) => option.key === value)?.value ?? value,
    );
    const text = words.join(", ").trim();
    return text ? [{ question, text }] : [];
  });
  const byType = (type: string) => answers.find((answer) => answer.question.type === type)?.text ?? "";

  const fullName = byType("FULL_NAME") || `${byType("FIRST_NAME")} ${byType("LAST_NAME")}`.trim();
  const rawPhone = byType("PHONE");
  const phone = normalizeLeadPhone(rawPhone);
  const custom = answers.filter(({ question }) => !["FULL_NAME", "FIRST_NAME", "LAST_NAME", "PHONE"].includes(question.type));

  const branch = custom.find(({ question }) => asksBranch(question));
  const haifa = custom.find(({ question }) => !asksBranch(question) && asksHaifa(question));
  const birth = custom.find(({ question, text }) => asksBirthYear(question) && birthYearFrom(text, thisYear) !== null);
  const rest = custom
    .filter((answer) => answer !== branch && answer !== haifa && answer !== birth)
    .map(({ question, text }) => `${question.label ?? question.key}: ${text}`);
  const info = [...(rawPhone && !phone ? [`טלפון כפי שנכתב בטופס: ${rawPhone}`] : []), ...rest].join("\n");

  return {
    name: cut(fullName, MAX_NAME) || NO_NAME,
    phone,
    isFromHaifa: haifa?.text === "כן",
    preferredLocation: branch ? cut(branch.text, MAX_LOCATION) : null,
    birthYear: birth ? birthYearFrom(birth.text, thisYear) : null,
    additionalInfo: cut(info, MAX_INFO) || null,
  };
}
