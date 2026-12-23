"use client";

import { useState } from "react";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import type { PlayerAssessment } from "@/types/assessment";
import { writtenNotes } from "../lib/compare-sections";
import { DatePick } from "./CompareCard";

/** What the coach wrote in an assessment, one date at a time; hidden while nothing was written. */
export function AssessmentNotesCard({
  assessments,
  today,
}: {
  /** Newest first. */
  assessments: readonly PlayerAssessment[];
  today: string;
}) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const withNotes = assessments.filter((assessment) => writtenNotes(assessment).length > 0);
  if (withNotes.length === 0) return null;
  const shown = withNotes.find((assessment) => assessment.id === pickedId) ?? withNotes[0];
  return (
    <PlayerCard
      title="הערות מהמבדק"
      end={<DatePick label="המבדק" options={withNotes} value={shown.id} onPick={setPickedId} today={today} />}
    >
      <dl className="grid gap-x-6 gap-y-4 lg:grid-cols-2">
        {writtenNotes(shown).map(({ label, text }) => (
          <div key={label}>
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 whitespace-pre-line break-words text-[15px]">{text}</dd>
          </div>
        ))}
      </dl>
    </PlayerCard>
  );
}
