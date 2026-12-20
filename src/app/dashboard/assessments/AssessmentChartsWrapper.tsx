"use client";

import type { PlayerAssessment } from "@/types/assessment";
import { AssessmentProgressCharts } from "@/features/progress-charts";

/** The trainee's metric charts; the card rating trend is staff-only. */
export function AssessmentChartsWrapper({ assessments }: { assessments: PlayerAssessment[] }) {
  return <AssessmentProgressCharts assessments={assessments} />;
}
