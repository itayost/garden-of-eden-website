"use client";

import { Lock } from "lucide-react";

import { answeredText } from "../../lib/format";
import { DateField } from "./DateField";
import { SurveyDetailsFields } from "./SurveyDetailsFields";
import type { LockedValues } from "./useLockedDetails";

const REOPEN_HINT = "סקר שנסגר לפי תאריך נפתח שוב עד התאריך החדש.";
const REOPEN_NO_END_HINT = "ייפתח שוב ללא תאריך סגירה";

/** What the close date field says about reopening: a later date, or no end date at all. */
function reopenHint(reopens: boolean, closesOn: string): string | undefined {
  if (!reopens) return undefined;
  return closesOn === "" ? REOPEN_NO_END_HINT : REOPEN_HINT;
}

interface LockedDetailsPanelProps {
  /** At least one: the Survey is locked because someone answered. */
  responseCount: number;
  values: LockedValues;
  /** The new close date (or none) opens a Survey that ended by date. */
  reopens: boolean;
  onEdit: (patch: Partial<LockedValues>) => void;
}

/** Why the rest is locked, and the three fields that are not. */
export function LockedDetailsPanel({ responseCount, values, reopens, onEdit }: LockedDetailsPanelProps) {
  return (
    <section aria-label="פרטי הסקר" className="flex flex-col gap-3.5 rounded-2xl border border-forest/10 bg-card p-4 lg:p-5">
      <div className="flex gap-2.5 rounded-xl bg-chip p-3 text-sm leading-relaxed">
        <Lock aria-hidden="true" className="mt-1 size-4 flex-none text-muted-foreground" />
        <p>
          <strong>{answeredText(responseCount)}.</strong> השאלות והקהל נעולים כדי שהתוצאות יישארו השוואתיות.
          אפשר לשנות כותרת, פתיח ותאריך סגירה.
        </p>
      </div>
      <SurveyDetailsFields
        idPrefix="locked"
        title={values.title}
        intro={values.intro}
        onTitleChange={(title) => onEdit({ title })}
        onIntroChange={(intro) => onEdit({ intro })}
      />
      <DateField
        id="locked-closes-on"
        label="נסגר"
        optional
        value={values.closesOn}
        hint={reopenHint(reopens, values.closesOn)}
        onChange={(closesOn) => onEdit({ closesOn })}
      />
    </section>
  );
}
