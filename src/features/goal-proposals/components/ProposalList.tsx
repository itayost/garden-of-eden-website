import { shortDate } from "@/lib/utils/iso-date";
import type { ProposalView } from "../lib/proposal-view";
import { ProposalCard } from "./ProposalCard";

/**
 * The Trainee's open Goal proposals at the top of the Goals card, with the
 * Assessment they come from. Renders nothing without a proposal.
 */
export function ProposalList({ proposals }: { proposals: readonly ProposalView[] }) {
  if (proposals.length === 0) return null;
  const assessmentDate = proposals.reduce(
    (newest, proposal) => (proposal.assessmentDate > newest ? proposal.assessmentDate : newest),
    "",
  );
  const sorted = [...proposals].sort((a, b) => a.rank - b.rank);

  return (
    <section className="pb-3" aria-label="הצעות יעד">
      <h3 className="text-sm font-bold">
        הצעות יעד <span className="font-normal text-muted-foreground">{proposals.length}</span>
      </h3>
      {assessmentDate && (
        <p className="text-[13px] text-muted-foreground">לפי המבדק מ-{shortDate(assessmentDate)}</p>
      )}
      <div className="divide-y divide-forest/10">
        {sorted.map((proposal) => (
          <ProposalCard key={proposal.id} proposal={proposal} />
        ))}
      </div>
    </section>
  );
}
