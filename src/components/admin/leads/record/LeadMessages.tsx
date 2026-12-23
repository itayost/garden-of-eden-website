import { ChevronDown } from "lucide-react";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { shortDateYear } from "@/lib/utils/iso-date";
import { LEAD_MESSAGE_TYPE_LABELS, type LeadFlowResponse, type LeadSentMessage } from "@/types/leads";

const at = (stamp: string) => `${shortDateYear(israelDateStr(stamp))} ${israelClock(stamp)}`;

const SUMMARY_CLASS =
  "flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden";

function Summary({ children }: { children: React.ReactNode }) {
  return (
    <summary className={SUMMARY_CLASS}>
      {children}
      <ChevronDown
        className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
        aria-hidden="true"
      />
    </summary>
  );
}

/** What the system sent the lead and what the questionnaire sent back, folded: a check, not daily work. */
export function LeadMessages({
  messages,
  responses,
}: {
  messages: readonly LeadSentMessage[];
  responses: readonly LeadFlowResponse[];
}) {
  return (
    <>
      {messages.length > 0 && (
        <details className="group">
          <Summary>הודעות שנשלחו ({messages.length})</Summary>
          <ul className="divide-y divide-forest/10 text-sm">
            {messages.map((message) => (
              <li key={message.id} className="flex items-center justify-between gap-3 py-2">
                <span>{LEAD_MESSAGE_TYPE_LABELS[message.message_type]}</span>
                <span className="tabular-nums text-muted-foreground">{at(message.sent_at)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {responses.length > 0 && (
        <details className="group">
          <Summary>תשובות השאלון ({responses.length})</Summary>
          <ul className="divide-y divide-forest/10 text-sm">
            {responses.map((response) => (
              <li key={response.id} className="space-y-1.5 py-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{response.screen || "לא ידוע"}</span>
                  <StateChip tone={response.is_complete ? "done" : "neutral"}>
                    {response.is_complete ? "הושלם" : "חלקי"}
                  </StateChip>
                </div>
                {response.data && (
                  <pre dir="ltr" className="overflow-x-auto rounded-lg bg-background p-2 text-xs">
                    {JSON.stringify(response.data, null, 2)}
                  </pre>
                )}
                <p className="tabular-nums text-muted-foreground">{at(response.created_at)}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
