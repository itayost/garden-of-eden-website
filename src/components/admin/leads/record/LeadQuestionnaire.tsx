import { hasQuestionnaire } from "@/lib/leads/lead-list";
import { AGE_GROUPS, FREQUENCY_OPTIONS, TEAMS } from "@/lib/whatsapp/flow-constants";
import type { Lead } from "@/types/leads";

/** An answer's Hebrew title; an unknown one shows as it was stored. */
const titleOf = (options: readonly { id: string; title: string }[], id: string | null) =>
  options.find((option) => option.id === id)?.title ?? id;

/** What the lead answered: the WhatsApp questionnaire, and where it is easier to train. */
export function LeadQuestionnaire({ lead }: { lead: Lead }) {
  const answers = [
    { label: "גיל", value: titleOf(AGE_GROUPS, lead.flow_age_group) },
    { label: "קבוצה", value: titleOf(TEAMS, lead.flow_team) },
    { label: "תדירות", value: titleOf(FREQUENCY_OPTIONS, lead.flow_frequency) },
    { label: "איפה נוח", value: lead.preferred_location },
  ].filter(({ value }) => value);

  return (
    <div className="space-y-3 rounded-xl bg-background px-4 py-3">
      {answers.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {answers.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-[13px] text-muted-foreground">{label}</dt>
              <dd className="text-[15px] font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {!hasQuestionnaire(lead) && (
        <p className="text-sm text-muted-foreground">השאלון בוואטסאפ עוד לא מולא.</p>
      )}
    </div>
  );
}
