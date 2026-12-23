import { Card } from "@/components/ui/card";
import type { SurveyReport } from "../../lib/report";
import { percentOf, reachSentence, segmentCounts } from "../../lib/results-view";

interface SummaryStripProps {
  totals: SurveyReport["totals"];
  byBranch: SurveyReport["byBranch"];
}

/**
 * Who answered, at a glance: one sentence, a bar of answered, saw and did not
 * answer, and never saw out of the Audience, and answered out of seen per branch.
 */
export function SummaryStrip({ totals, byBranch }: SummaryStripProps) {
  const counts = segmentCounts(totals);
  return (
    <Card role="region" aria-label="סיכום התשובות" className="gap-3 p-4 lg:p-5">
      <p className="text-[17px] leading-snug">
        <strong>{totals.answered === 1 ? "אחד ענה" : `${totals.answered} ענו`}</strong> {reachSentence(totals)}
      </p>
      <div
        role="img"
        aria-label={`מתוך ${totals.audience} חניכים: ענו ${counts.answered}, ראו ולא ענו ${counts.seen}, לא ראו ${counts.unseen}`}
        className="flex h-3 gap-0.5 overflow-hidden rounded-full"
      >
        <span className="bg-forest" style={{ inlineSize: `${percentOf(counts.answered, totals.audience)}%` }} />
        <span className="bg-[#E3A53A]" style={{ inlineSize: `${percentOf(counts.seen, totals.audience)}%` }} />
        <span className="flex-1 bg-chip" />
      </div>
      {byBranch.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {byBranch.map((branch) => (
            <li key={branch.branchId}>
              {branch.name} {branch.answered} מ-{branch.seen}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
