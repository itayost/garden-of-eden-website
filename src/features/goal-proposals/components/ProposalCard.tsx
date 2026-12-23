"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  droppedReasonLine,
  sensitiveNotes,
  standingLine,
  targetLine,
  type ProposalView,
} from "../lib/proposal-view";
import { ChangeTargetDialog } from "./ChangeTargetDialog";
import { RejectProposalDialog } from "./RejectProposalDialog";
import { PROPOSAL_BUTTON_CLASS } from "./button-class";
import { useProposalActions } from "./useProposalActions";

/**
 * One Goal proposal: the metric, the target the code set and where the
 * player stands, any `sensitive` warning, the model's reason (or why it was
 * removed), the chosen drills, and קבל, שנה יעד, דחה.
 */
export function ProposalCard({ proposal }: { proposal: ProposalView }) {
  const actions = useProposalActions(proposal);
  const warnings = sensitiveNotes(proposal.problems);

  return (
    <article className="space-y-1.5 py-3 text-sm">
      <div>
        <h4 className="text-[15px] font-bold">{proposal.label}</h4>
        {proposal.facts && (
          <p className="text-[13px] text-muted-foreground tabular-nums">
            {standingLine(proposal.facts)}
            <br />
            {proposal.facts.basis}
          </p>
        )}
      </div>
      <p className="text-base font-bold tabular-nums">{targetLine(proposal)}</p>

      {warnings.map((warning) => (
        <p key={warning} className="rounded-lg bg-attention px-2.5 py-1.5 font-semibold text-attention-ink">
          {warning}
        </p>
      ))}

      {proposal.reason ? (
        <p>{proposal.reason}</p>
      ) : (
        <p className="text-[13px] text-muted-foreground">{droppedReasonLine(proposal.problems)}</p>
      )}

      {proposal.drills.length > 0 && (
        <ul aria-label="תרגילים" className="space-y-0.5 text-[13.5px] text-muted-foreground">
          {proposal.drills.map((drill) => (
            <li key={drill.id}>
              <span className="font-semibold">{drill.name}</span>
              {drill.why && `: ${drill.why}`}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-1.5 pt-1.5">
        <Button
          type="button"
          className={PROPOSAL_BUTTON_CLASS}
          disabled={actions.locked}
          onClick={() => void actions.accept()}
        >
          {actions.busy === "accept" && <Loader2 className="animate-spin" aria-hidden="true" />}
          קבל
        </Button>
        <ChangeTargetDialog
          key={proposal.id}
          proposal={proposal}
          disabled={actions.locked}
          onChange={actions.changeTarget}
        />
        <RejectProposalDialog
          key={`reject-${proposal.id}`}
          proposalId={proposal.id}
          label={proposal.label}
          disabled={actions.locked}
          onReject={actions.reject}
        />
      </div>
    </article>
  );
}
