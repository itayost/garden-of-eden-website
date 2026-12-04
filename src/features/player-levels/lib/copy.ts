/** The level card's Hebrew lines. Pure. */
import type { LevelCardView } from "./level-card";
import { multiplierLabel } from "./level-card";

const n = (value: number) => value.toLocaleString("he-IL");

export function toNextLine(view: LevelCardView): string {
  return `עוד ${n(view.standing.toNext)} נקודות לרמה ${view.standing.level + 1}`;
}

export function streakLine(view: LevelCardView): string {
  if (view.streakWeeks === 0) return "עוד לא התחלת רצף";
  return view.streakWeeks === 1 ? "שבוע אחד ברצף" : `${view.streakWeeks} שבועות ברצף`;
}

export function weekLine(view: LevelCardView): string {
  const done = `${view.weekTrained} מתוך ${view.weekTarget}`;
  return view.weekTarget === 1 ? `אימונים השבוע: ${done}` : `אימונים השבוע: ${done} (יעד השבוע ${view.weekTarget})`;
}

export function nextStepLine(view: LevelCardView): string | null {
  if (!view.nextStep) return "הגעת למכפיל הכי גבוה";
  const label = multiplierLabel(view.nextStep.multiplier);
  if (view.nextStep.weeksLeft === 0) return `השבוע הזה מעלה אותך למכפיל ${label}`;
  if (view.nextStep.weeksLeft === 1) return `עוד שבוע מלא אחד למכפיל ${label}`;
  return `עוד ${view.nextStep.weeksLeft} שבועות מלאים למכפיל ${label}`;
}

export function pendingLine(view: LevelCardView): string | null {
  if (view.weekPending === 0) return null;
  return `${n(view.weekPending)} נקודות מהשבוע הזה ייכנסו ביום ראשון`;
}
