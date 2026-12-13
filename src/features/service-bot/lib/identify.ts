/**
 * Who writes from a WhatsApp number, as the bot knows it: the trainee whose
 * login phone it is, and the children who list it as their parent's phone.
 * The model is told first names and branches only, never an id, another
 * phone or a medical detail, and the bot's tools act only on these people.
 * Pure.
 */
import { firstWord } from "@/lib/utils/profile";
import { profilePhone, type PhoneMatches } from "./contacts";

/** "self": the trainee writes from their own number; "child": the number is this trainee's parent's. */
export type Relation = "self" | "child";

export interface PersonBehind {
  readonly profileId: string;
  readonly firstName: string;
  readonly relation: Relation;
  readonly branchIds: readonly string[];
}

const NO_NAME = "ללא שם";

/** The trainees behind a number: the trainee first, then the children; one entry per profile. */
export function peopleBehind(waPhone: string, matches: PhoneMatches): PersonBehind[] {
  const plus = profilePhone(waPhone);
  const own = matches.trainees
    .filter((row) => row.phone === plus)
    .map((row) => ({ id: row.id, name: row.full_name, relation: "self" as const }));
  const children = matches.children
    .filter((row) => row.guardian_phone === plus)
    .map((row) => ({ id: row.id, name: row.full_name, relation: "child" as const }));
  const unique = [...own, ...children].filter((row, index, all) => all.findIndex((other) => other.id === row.id) === index);
  return unique.map((row) => ({
    profileId: row.id,
    firstName: firstWord(row.name) || NO_NAME,
    relation: row.relation,
    branchIds: matches.branchesByProfile.get(row.id) ?? [],
  }));
}

export type PersonPick = { readonly person: PersonBehind } | { readonly refusal: string };

/** The one person a tool call means: by first name, or the only one on the number. */
export function pickPerson(people: readonly PersonBehind[], name: string | null): PersonPick {
  if (people.length === 0) {
    return { refusal: "המספר הזה לא רשום אצלנו כשחקן או כהורה, ולכן אין גישה לפרטי מנוי. אם זה מספר אחר מזה שרשום, העבר לצוות." };
  }
  const wanted = firstWord(name);
  const matching = wanted === "" ? people : people.filter((person) => person.firstName === wanted);
  if (matching.length === 1) return { person: matching[0] };
  const names = people.map((person) => person.firstName).join(", ");
  if (matching.length === 0) return { refusal: `אין שחקן בשם הזה על המספר הזה. רשומים עליו: ${names}.` };
  if (wanted !== "") return { refusal: `על המספר הזה רשומים כמה שחקנים בשם ${wanted}. העבר לצוות (hand_off).` };
  return { refusal: `על המספר הזה רשומים כמה שחקנים (${names}). שאל על מי מדובר, לפי שם פרטי.` };
}

/** Whether the person trains at the branch. */
export const trainsAt = (person: PersonBehind, branchId: string | null) =>
  branchId !== null && person.branchIds.includes(branchId);

/** The note the model gets on who writes: first names and branch names only. */
export function contactNote(people: readonly PersonBehind[], branches: readonly { id: string; name: string }[]): string {
  if (people.length === 0) {
    return "Who writes: no player or parent is registered on this number. Treat the writer as a new or prospective customer; you have no access to any plan.";
  }
  const branchNames = (person: PersonBehind) => {
    const names = person.branchIds.flatMap((id) => branches.find((branch) => branch.id === id)?.name ?? []);
    return names.length > 0 ? names.join(", ") : "אין סניף";
  };
  const lines = people.map((person) =>
    person.relation === "self"
      ? `- ${person.firstName} (branch: ${branchNames(person)}): the player, writing from their own number.`
      : `- ${person.firstName} (branch: ${branchNames(person)}): a player whose parent's number this is.`,
  );
  return [
    "Who writes: this number is registered with the academy. The players on it:",
    ...lines,
    "A registered customer is not a lead. When it is unclear which player a question is about, ask by first name.",
  ].join("\n");
}
