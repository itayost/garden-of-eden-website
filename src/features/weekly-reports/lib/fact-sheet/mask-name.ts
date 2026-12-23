/**
 * Coaches write a player's name inside their free text, and the terms promise
 * families that no name reaches the model. Pure.
 */
import { NAME_PLACEHOLDER } from "../fill-name";

/** Up to two prefix letters before a name: "ל", "וב". */
const PREFIX = "([והבלמשכ]{0,2})";
/** A shorter name with a prefix is too often a word of its own ("לבן"). */
const MIN_PREFIXED = 3;

/**
 * Everyday words that read as a prefix and a short name ("כדור" is not דור,
 * "בגיל" is not גיל). Masking them would break the sentence and give the name
 * away.
 */
const EVERYDAY_WORDS: ReadonlySet<string> = new Set([
  "כדור",
  "הכדור",
  "בכדור",
  "לכדור",
  "וכדור",
  "שכדור",
  "מכדור",
  "בגיל",
  "הגיל",
  "בנוי",
  "בתום",
  "כתום",
  "באור",
  "האור",
]);

/** A first name cut shorter than this is no longer a name. */
const MIN_SHORT_FORM = 3;
/** Cut names that are words of their own ("אלו" is not אלון, "על ידי" is not ידין). */
const NOT_SHORT_FORMS: ReadonlySet<string> = new Set(["אלו", "כפי", "בני", "אבי", "אור", "אופי", "ידי", "עמי"]);

/** The letters-only words of a name; a single letter is no name. */
function nameWords(name: string): string[] {
  return (name.match(/[\p{L}\p{M}'׳"״-]+/gu) ?? []).filter((word) => word.length > 1);
}

/**
 * Other ways a coach writes a first name: cut short ("אלכס" for אלכסנדר),
 * longest first, or in the other spelling of a name that opens with "יהו"
 * (יהונתן, יונתן).
 */
function shortForms(first: string): string[] {
  const other = first.startsWith("יהו") ? [`יו${first.slice(3)}`] : first.startsWith("יו") ? [`יהו${first.slice(2)}`] : [];
  const cuts = Array.from({ length: Math.max(0, first.length - MIN_SHORT_FORM) }, (_, i) => first.slice(0, -1 - i));
  return [...other, ...cuts.filter((cut) => !NOT_SHORT_FORMS.has(cut))];
}

/** Every word to take out for a full name: the whole names first; "X + Y" gives both children. */
function wordsToMask(fullName: string): string[] {
  const names = fullName.split("+").map(nameWords);
  return [...names.flat(), ...names.flatMap(([first]) => (first === undefined ? [] : shortForms(first)))];
}

function wholeWord(name: string): RegExp {
  const prefix = name.length >= MIN_PREFIXED ? PREFIX : "()";
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<!\\p{L})${prefix}${escaped}(?!\\p{L})`, "gu");
}

/** The text with the player's names replaced by `{שם}`, a prefix letter kept, a full name once. */
export function maskName(text: string, fullName: string | null): string {
  const masked = wordsToMask(fullName ?? "").reduce(
    (current, name) =>
      current.replace(wholeWord(name), (word: string, prefix: string) =>
        EVERYDAY_WORDS.has(word) ? word : `${prefix}${NAME_PLACEHOLDER}`,
      ),
    text,
  );
  return masked.replace(/\{שם\}(?:\s+\{שם\})+/g, NAME_PLACEHOLDER);
}
