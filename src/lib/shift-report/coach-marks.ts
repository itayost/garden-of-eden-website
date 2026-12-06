/**
 * The marks coaches give a trainee in Shift reports, for player levels and
 * anything else that rewards them. Pure, and the one reader of these columns
 * for that purpose: a Training star (1 to 2 per report), praise sent, and a
 * notable improvement (שיפור בולט, stored as an achievement).
 */

import { parsePerTrainee } from "@/lib/utils/trainee-notes";

export type CoachMarkKind = "star" | "praise" | "improved";

export interface CoachMark {
  kind: CoachMarkKind;
  date: string;
  trainerId: string;
}

export interface CoachMarkReport {
  trainer_id: string;
  report_date: string;
  training_star_ids?: readonly string[] | null;
  praise_trainee_ids?: readonly string[] | null;
  praise_per_trainee?: unknown;
  achievements_trainee_ids?: readonly string[] | null;
  achievements_per_trainee?: unknown;
}

const KIND_ORDER: readonly CoachMarkKind[] = ["star", "praise", "improved"];

function names(ids: readonly string[] | null | undefined, perTrainee: unknown, traineeId: string): boolean {
  return (ids ?? []).includes(traineeId) || Object.hasOwn(parsePerTrainee(perTrainee) ?? {}, traineeId);
}

export function coachMarks(reports: readonly CoachMarkReport[], traineeId: string): CoachMark[] {
  const marks = reports.flatMap((report) => {
    const named: Record<CoachMarkKind, boolean> = {
      star: (report.training_star_ids ?? []).includes(traineeId),
      praise: names(report.praise_trainee_ids, report.praise_per_trainee, traineeId),
      improved: names(report.achievements_trainee_ids, report.achievements_per_trainee, traineeId),
    };
    return KIND_ORDER.filter((kind) => named[kind]).map((kind) => ({
      kind,
      date: report.report_date,
      trainerId: report.trainer_id,
    }));
  });
  return [...marks].sort(
    (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.date.localeCompare(b.date),
  );
}
