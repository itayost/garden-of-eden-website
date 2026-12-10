import type { IntakeAnswers } from "./types";

/** The four health questions where one "yes" means a doctor first (question 8). */
const DOCTOR_FIRST_QUESTIONS: readonly (readonly [string, string])[] = [
  ["h_heart", "בעיה בלב או בלחץ דם"],
  ["h_chest", "כאב או לחץ בחזה"],
  ["h_faint", "התעלפות או סחרחורת במאמץ"],
  ["h_family", "מוות פתאומי או מחלת לב במשפחה לפני גיל 50"],
];

/**
 * Why this player may not start without a doctor's clearance, from the coach
 * appendix: a "yes" in one of the first four health questions, pain that was
 * never diagnosed or that comes at night or with swelling, or a return from
 * injury without a physio's or doctor's clearance. Empty means none needed.
 */
export function doctorReasons(answers: IntakeAnswers): string[] {
  const yes = (id: string) => answers[id] === "yes";
  const reasons = DOCTOR_FIRST_QUESTIONS.filter(([id]) => yes(id)).map(([, reason]) => reason);
  if (yes("pain_now") && yes("pain_night_swelling")) reasons.push("כאב בלילה או נפיחות");
  if (yes("pain_now") && answers.pain_diagnosed === "no") reasons.push("כאב שלא אובחן");
  if (answers.season_phase === "returning" && answers.rehab_cleared === "no") reasons.push("חוזר מפציעה בלי אישור לחזור");
  return reasons;
}

export const needsDoctorClearance = (answers: IntakeAnswers): boolean => doctorReasons(answers).length > 0;
