import { isImprovement } from "@/features/assessment-comparison/lib/comparison-utils";
import { isLowerBetter } from "@/types/assessment";

export interface ValueChange {
  /** "מהיר ב-0.03", "יותר ב-8", "בלי שינוי". */
  text: string;
  tone: "better" | "worse" | "same";
}

/** Tests are typed to a thousandth of a second, so a smaller gap is only float noise. */
const round = (value: number) => Math.round(value * 1000) / 1000;

/** One test's value against the one before it; null while either is missing. */
export function valueChange(
  field: string,
  before: number | null | undefined,
  now: number | null | undefined,
): ValueChange | null {
  if (typeof before !== "number" || typeof now !== "number") return null;
  const delta = round(now - before);
  const better = isImprovement(field, delta);
  if (better === null) return { text: "בלי שינוי", tone: "same" };
  const [up, down] = isLowerBetter(field) ? ["איטי", "מהיר"] : ["יותר", "פחות"];
  return { text: `${delta > 0 ? up : down} ב-${Math.abs(delta)}`, tone: better ? "better" : "worse" };
}

export const CHANGE_TONE_CLASS: Record<ValueChange["tone"], string> = {
  better: "font-semibold text-done-ink",
  worse: "font-semibold text-destructive",
  same: "text-muted-foreground",
};
