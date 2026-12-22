/**
 * Class strings shared by the Survey sheet and the dashboard card. Tailwind
 * reads them from here, so each one is a complete literal. The sheet is the
 * trainee area's white card: forest text, raised surfaces on paper with a
 * hairline, and a chosen answer in forest, like the open tab of a segment.
 */

/** Body text on the sheet. */
export const SHEET_TEXT = "text-forest";

/** Secondary text: intros, hints, counters. */
export const SOFT_TEXT = "text-forest/75";

/** Captions and meta lines. */
export const FAINT_TEXT = "text-muted-foreground";

/** A raised surface with a hairline: option rows, rating tiles, chips. */
export const RAISED = "border border-forest/10 bg-paper";

/** The same surface as a thumb target: hover brightens the hairline. */
export const RAISED_TARGET = `${RAISED} hover:border-forest/30`;

/** A chosen answer: forest outline over the chip wash. */
export const CHOSEN = "border border-forest bg-chip";

/** The trainee area's buttons carry no shadow; kept as a name for the sheet's parts. */
export const BUTTON_SHADOW = "shadow-none";
