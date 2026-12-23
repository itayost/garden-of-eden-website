import { COMPARE_SECTIONS, measuredValue } from "@/features/player-assessments/lib/compare-sections";
import type { RatingDataPoint } from "@/features/progress-charts";
import { isLowerBetter, type PlayerAssessment } from "@/types/assessment";

/** Points a card's width holds with their values readable. */
const MOST_POINTS = 6;

export interface ProgressSeries {
  key: string;
  label: string;
  unit: string | null;
  lowerIsBetter: boolean;
  /** Oldest first, only days the test was done. */
  points: { day: string; value: number }[];
}

export interface ProgressGroup {
  title: string;
  series: ProgressSeries[];
}

const lastPoints = (points: ProgressSeries["points"]) =>
  [...points].sort((a, b) => a.day.localeCompare(b.day)).slice(-MOST_POINTS);

/** What can be drawn over time, by kind: every test done at least twice, and the overall rating. */
export function progressGroups(
  assessments: readonly PlayerAssessment[],
  ratings: readonly Pick<RatingDataPoint, "date" | "overall_rating">[],
): ProgressGroup[] {
  const tests = COMPARE_SECTIONS.map((section) => ({
    title: section.title,
    series: section.rows.map((row) => ({
      key: row.field as string,
      label: row.label,
      unit: row.unit ?? null,
      lowerIsBetter: isLowerBetter(row.field),
      points: lastPoints(
        assessments.flatMap((assessment) => {
          const value = measuredValue(assessment, row.field);
          return value === null ? [] : [{ day: assessment.assessment_date, value }];
        }),
      ),
    })),
  }));
  const overall: ProgressGroup = {
    title: "דירוג",
    series: [
      {
        key: "overall_rating",
        label: "דירוג כללי",
        unit: null,
        lowerIsBetter: false,
        points: lastPoints(
          ratings.flatMap((rating) =>
            rating.overall_rating === null ? [] : [{ day: rating.date.slice(0, 10), value: rating.overall_rating }],
          ),
        ),
      },
    ],
  };
  return [...tests, overall]
    .map((group) => ({ ...group, series: group.series.filter((series) => series.points.length >= 2) }))
    .filter((group) => group.series.length > 0);
}

/** Where each point stands, 0 to 1 across and down; higher on the chart is always better. */
export function plotPoints({ points, lowerIsBetter }: Pick<ProgressSeries, "points" | "lowerIsBetter">) {
  const values = points.map((point) => point.value);
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  return points.map((point, index) => {
    const height = range === 0 ? 0.5 : (point.value - low) / range;
    return { ...point, x: points.length === 1 ? 0.5 : index / (points.length - 1), y: lowerIsBetter ? height : 1 - height };
  });
}
