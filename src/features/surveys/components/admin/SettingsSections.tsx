"use client";

import { useState } from "react";
import { Calendar, Users } from "lucide-react";

import type { BranchOption } from "@/types/branches";
import type { EditorForm } from "../../lib/editor-model";
import { audienceSummary, datesSummary, reachCount } from "../../lib/format";
import { AudiencePicker } from "./AudiencePicker";
import { CollapsibleSection } from "./CollapsibleSection";
import { DateField } from "./DateField";
import { SurveyDetailsFields } from "./SurveyDetailsFields";
import { useAudienceYears } from "./useAudienceYears";

type FormChange = (patch: Partial<EditorForm>) => void;

const SECTION_ICON = "size-4";

/** Title and intro. Not folded: a Survey is nothing without them. */
export function DetailsSection({ form, onChange }: { form: EditorForm; onChange: FormChange }) {
  return (
    <section className="flex flex-col gap-3.5 p-4 lg:p-5">
      <h2 className="text-lg font-bold">הגדרות הסקר</h2>
      <SurveyDetailsFields
        idPrefix="builder"
        title={form.title}
        intro={form.intro ?? ""}
        onTitleChange={(title) => onChange({ title })}
        onIntroChange={(intro) => onChange({ intro: intro === "" ? null : intro })}
      />
    </section>
  );
}

interface AudienceSectionProps {
  form: EditorForm;
  branches: readonly BranchOption[];
  onChange: FormChange;
}

/**
 * Branches and birth years. It reads the head counts itself, because the
 * folded line on a phone and the picker both show them. Open at the start
 * only while no branch is chosen.
 */
export function AudienceSection({ form, branches, onChange }: AudienceSectionProps) {
  const audience = useAudienceYears(form.branchIds);
  const [open, setOpen] = useState(form.branchIds.length === 0);
  const names = branches.filter((branch) => form.branchIds.includes(branch.id)).map((b) => b.nameHe);
  const reach =
    audience.status === "ready" ? reachCount(form.birthYears, audience.years, audience.total) : null;

  return (
    <CollapsibleSection
      title="למי נשלח"
      icon={<Users aria-hidden="true" className={SECTION_ICON} />}
      summary={audienceSummary(names, form.birthYears, reach)}
      open={open}
      onToggle={() => setOpen(!open)}
    >
      <AudiencePicker
        branches={branches}
        branchIds={form.branchIds}
        birthYears={form.birthYears}
        audience={audience}
        onBranchesChange={(branchIds) => onChange({ branchIds })}
        onYearsChange={(birthYears) => onChange({ birthYears })}
      />
    </CollapsibleSection>
  );
}

/** When the Survey opens and, optionally, when it closes. */
export function DatesSection({ form, today, onChange }: { form: EditorForm; today: string; onChange: FormChange }) {
  const [open, setOpen] = useState(false);
  return (
    <CollapsibleSection
      title="תאריכים"
      icon={<Calendar aria-hidden="true" className={SECTION_ICON} />}
      summary={datesSummary(form.opensOn, form.closesOn)}
      open={open}
      onToggle={() => setOpen(!open)}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <DateField
          id="builder-opens-on"
          label="נפתח"
          value={form.opensOn}
          onChange={(opensOn) => {
            if (opensOn !== "") onChange({ opensOn });
          }}
        />
        <DateField
          id="builder-closes-on"
          label="נסגר"
          optional
          value={form.closesOn ?? ""}
          min={form.opensOn > today ? form.opensOn : today}
          onChange={(closesOn) => onChange({ closesOn: closesOn === "" ? null : closesOn })}
        />
      </div>
    </CollapsibleSection>
  );
}
