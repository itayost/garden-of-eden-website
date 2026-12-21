/**
 * How a sent Weekly report or "התגעגענו" reads in the staff WhatsApp screen
 * (/admin/whatsapp), where the send job stores it in the conversation of the
 * number it went to. The template's own words live at Meta; this names what
 * went and to whom. The report link is left out on purpose: staff opening the
 * family's link would count as the family's first open. Pure.
 */
export interface InboxNoteInput {
  readonly kind: "report" | "missed_you";
  readonly to: "parent" | "player";
  readonly firstName: string;
}

const RECIPIENT = { parent: "להורה", player: "לשחקן" } as const;

/** `firstName` as `firstNameOf()` gives it, never empty. */
export function inboxNote(input: InboxNoteInput): string {
  const what = input.kind === "report" ? `הדוח השבועי של ${input.firstName}` : `"התגעגענו" על ${input.firstName}`;
  return `נשלח ${RECIPIENT[input.to]}: ${what}`;
}
