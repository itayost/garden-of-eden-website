/**
 * The level card's Hebrew lines. Pure. Written for a ten year old: points per
 * training rather than a bare multiplier, and no gendered verbs.
 */
import type { LevelCardView } from "./level-card";
import { multiplierLabel } from "./level-card";

const n = (value: number) => value.toLocaleString("he-IL");

export function toNextLine(view: LevelCardView): string {
  return `עוד ${n(view.standing.toNext)} נקודות לרמה ${view.standing.level + 1}`;
}

export function streakLine(view: LevelCardView): string {
  if (view.streakWeeks === 0) {
    if (view.standing.total === 0) return `האימון הראשון שווה ${view.perTraining} נקודות`;
    return view.weekTarget > 1 ? "הרצף מתחיל בשבוע מלא" : "הרצף מתחיל באימון הבא";
  }
  return view.streakWeeks === 1 ? "שבוע מלא אחד ברצף" : `${view.streakWeeks} שבועות מלאים ברצף`;
}

export function weekLine(view: LevelCardView): string {
  return `אימונים השבוע: ${view.weekTrained} מתוך ${view.weekTarget}`;
}

/** The pill's spoken text: the multiplier and what it means. */
export function multiplierSpoken(view: LevelCardView): string {
  return `מכפיל ${multiplierLabel(view.multiplier)}: כל אימון שווה ${view.perTraining} נקודות`;
}

export interface NextStepLine {
  text: string;
  /** The top multiplier: the best a player can reach, shown as such. */
  top: boolean;
}

export function nextStepLine(view: LevelCardView): NextStepLine {
  if (!view.nextStep) return { text: `מכפיל השיא: כל אימון שווה ${view.perTraining} נקודות`, top: true };
  const worth = `כל אימון יהיה שווה ${view.nextStep.perTraining} נקודות`;
  if (view.nextStep.weeksLeft === 0) return { text: `מהשבוע הבא ${worth}`, top: false };
  if (view.nextStep.weeksLeft === 1) return { text: `עוד שבוע מלא אחד, ו${worth}`, top: false };
  return { text: `עוד ${view.nextStep.weeksLeft} שבועות מלאים, ו${worth}`, top: false };
}

export function pendingLine(view: LevelCardView): string | null {
  if (view.weekPending === 0) return null;
  return `${n(view.weekPending)} נקודות מהשבוע הזה ייכנסו ביום ראשון`;
}

/** "How do I earn points", for the card's fold. */
export function howItWorks(weekTarget: number): string[] {
  return [
    "כל אימון שווה 10 נקודות, כפול המכפיל.",
    weekTarget > 1
      ? `שבוע מלא: ${weekTarget} אימונים בשבוע (ראשון עד שבת).`
      : "שבוע מלא: לפחות אימון אחד בשבוע (ראשון עד שבת).",
    "4 שבועות מלאים ברצף מעלים את המכפיל: פי 1.2, אחרי 8 פי 1.5, אחרי 12 פי 2.",
    weekTarget > 1
      ? "שבוע עם פחות אימונים מזה מוריד את המכפיל שלב אחד, ורצף של פחות מ-4 שבועות מתאפס. שבוע בהקפאה, שהמועדון סגור או שאימון בוטל על ידי הצוות לא שובר את הרצף."
      : "שבוע בלי אימונים מוריד את המכפיל שלב אחד, ורצף של פחות מ-4 שבועות מתאפס. שבוע בהקפאה, שהמועדון סגור או שאימון בוטל על ידי הצוות לא שובר את הרצף.",
    "הנקודות של השבוע נכנסות ביום ראשון בבוקר, והן מעלות רמה.",
  ];
}
