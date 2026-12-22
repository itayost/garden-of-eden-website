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

/** The letters-only words of a full name; "X + Y" gives both names. */
function nameWords(fullName: string): string[] {
  return (fullName.match(/[\p{L}\p{M}'׳"״-]+/gu) ?? []).filter((word) => word.length > 1);
}

function wholeWord(name: string): RegExp {
  const prefix = name.length >= MIN_PREFIXED ? PREFIX : "()";
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<!\\p{L})${prefix}${escaped}(?!\\p{L})`, "gu");
}

/** The text with the player's names replaced by `{שם}`, a prefix letter kept, a full name once. */
export function maskName(text: string, fullName: string | null): string {
  const masked = nameWords(fullName ?? "").reduce(
    (current, name) =>
      current.replace(wholeWord(name), (word: string, prefix: string) =>
        EVERYDAY_WORDS.has(word) ? word : `${prefix}${NAME_PLACEHOLDER}`,
      ),
    text,
  );
  return masked.replace(/\{שם\}(?:\s+\{שם\})+/g, NAME_PLACEHOLDER);
}
