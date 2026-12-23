export type SessionCell = "used" | "booked" | "left";

/** Past this many sessions the cells are too thin to count, so a bar in proportion is drawn. */
export const MAX_CELLS = 20;

interface CardSessions {
  used: number;
  booked: number;
  /** Null for a Plan sold by time. */
  sessionsLeft: number | null;
}

/** One cell per session of a Card: used, then booked ahead, then left. Null for a Plan sold by time. */
export function sessionCells({ used, booked, sessionsLeft }: CardSessions): SessionCell[] | null {
  if (sessionsLeft === null) return null;
  const cells = (kind: SessionCell, count: number) => Array.from({ length: Math.max(0, count) }, () => kind);
  return [...cells("used", used), ...cells("booked", booked), ...cells("left", sessionsLeft)];
}

/**
 * What a Card's cells say in words, for the legend and the screen reader.
 * What is left is said only when the card's headline does not already say it.
 */
export function sessionLegend(
  { used, booked, sessionsLeft }: CardSessions,
  headline: number | null = null,
): { kind: SessionCell; text: string }[] {
  if (sessionsLeft === null) return [];
  return [
    { kind: "used" as const, text: used === 1 ? "אחד נוצל" : `${used} נוצלו`, shown: used > 0 },
    { kind: "booked" as const, text: booked === 1 ? "אחד שמור ביומן" : `${booked} שמורים ביומן`, shown: booked > 0 },
    { kind: "left" as const, text: sessionsLeft === 1 ? "אחד נותר" : `${sessionsLeft} נותרו`, shown: sessionsLeft !== headline },
  ]
    .filter((part) => part.shown)
    .map(({ kind, text }) => ({ kind, text }));
}
