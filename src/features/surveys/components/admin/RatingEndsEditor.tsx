"use client";

import { Input } from "@/components/ui/input";
import { SURVEY_LIMITS } from "../../lib/types";

interface RatingEndsEditorProps {
  questionNumber: number;
  lowLabel: string | null;
  highLabel: string | null;
  onChange: (labels: { lowLabel: string | null; highLabel: string | null }) => void;
}

/** A blank label means no label. */
const orNull = (value: string): string | null => (value === "" ? null : value);

/** What 1 and 5 mean on a rating, for the Trainee; both optional. */
export function RatingEndsEditor({ questionNumber, lowLabel, highLabel, onChange }: RatingEndsEditorProps) {
  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium">
        קצות הסולם <span className="text-[13px] font-normal text-muted-foreground">לא חובה</span>
      </span>
      <div className="grid grid-cols-2 gap-2.5 lg:max-w-md">
        <End
          rating={1}
          questionNumber={questionNumber}
          placeholder="בכלל לא"
          value={lowLabel}
          onChange={(value) => onChange({ lowLabel: value, highLabel })}
        />
        <End
          rating={5}
          questionNumber={questionNumber}
          placeholder="מאוד"
          value={highLabel}
          onChange={(value) => onChange({ lowLabel, highLabel: value })}
        />
      </div>
    </div>
  );
}

function End({
  rating,
  questionNumber,
  placeholder,
  value,
  onChange,
}: {
  rating: 1 | 5;
  questionNumber: number;
  placeholder: string;
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden="true" className="text-sm font-semibold tabular-nums">
        {rating}
      </span>
      <Input
        value={value ?? ""}
        maxLength={SURVEY_LIMITS.labelMax}
        placeholder={placeholder}
        aria-label={`תווית לדירוג ${rating} בשאלה ${questionNumber}`}
        className="h-11 rounded-xl bg-card lg:h-10"
        onChange={(event) => onChange(orNull(event.target.value))}
      />
    </div>
  );
}
