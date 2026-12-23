import { Card } from "@/components/ui/card";
import type { SurveyState } from "../../lib/types";

const STATE_LABEL: Record<Exclude<SurveyState, "draft">, string> = {
  scheduled: "מתוכנן",
  open: "פתוח",
  ended: "הסתיים",
};

interface SurveyFactsProps {
  state: Exclude<SurveyState, "draft">;
  /** "חיפה, קריית אתא · ילידי 2013 עד 2015". */
  audience: string;
  audienceCount: number;
  /** "22.10 עד 5.11 · נשארו 7 ימים". */
  dates: string;
  writerName: string;
}

/** Who the Survey went to, when it runs and who wrote it. */
export function SurveyFacts({ state, audience, audienceCount, dates, writerName }: SurveyFactsProps) {
  const facts = [
    { label: "נשלח ל", value: `${audience}, ${audienceCount === 1 ? "חניך אחד" : `${audienceCount} חניכים`}` },
    { label: STATE_LABEL[state], value: dates },
    ...(writerName === "" ? [] : [{ label: "נכתב על ידי", value: writerName }]),
  ];
  return (
    <Card className="gap-3 p-4 lg:p-5">
      <h2 className="font-bold">פרטים</h2>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm leading-snug">
        {facts.map(({ label, value }) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
