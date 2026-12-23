"use client";

import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import type { BranchOption } from "@/types/branches";
import type { EditorForm } from "../../lib/editor-model";
import { AudienceSection, DatesSection, DetailsSection } from "./SettingsSections";

interface SettingsColumnProps {
  form: EditorForm;
  branches: readonly BranchOption[];
  today: string;
  onChange: (patch: Partial<EditorForm>) => void;
}

/** The settings beside the Questions: details, audience and dates. On a phone the last two fold to a line each. */
export function SettingsColumn({ form, branches, today, onChange }: SettingsColumnProps) {
  return (
    <aside aria-label="הגדרות הסקר" className={LIST_CARD_CLASS}>
      <DetailsSection form={form} onChange={onChange} />
      <AudienceSection form={form} branches={branches} onChange={onChange} />
      <DatesSection form={form} today={today} onChange={onChange} />
    </aside>
  );
}
