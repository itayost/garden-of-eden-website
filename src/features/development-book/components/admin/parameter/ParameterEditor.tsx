"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { SaveBar } from "@/components/admin/lists/SaveBar";
import { AreaField, TextField } from "@/components/admin/lists/TextFields";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  saveParameterAgeRows,
  saveParameterDrills,
  updateParameter,
  type AdminParameterForEdit,
} from "@/features/development-book/lib/actions/admin-book-parameters";
import {
  afterSave,
  parameterPayload,
  parameterValues,
  type ParameterSection,
  type ParameterValues,
} from "@/features/development-book/lib/parameter-form";
import type { BookMuscle } from "@/features/development-book/lib/types";
import { confirmLeaving, useUnsavedWarning } from "@/hooks/useUnsavedWarning";
import { BOOK_PATH } from "../BookTabs";
import { PositionGroupPicker } from "../PositionGroupPicker";
import { AgesSection } from "./AgesSection";
import { DrillsSection } from "./DrillsSection";
import { ParameterSectionNav } from "./ParameterSectionNav";

interface ParameterEditorProps {
  parameter: AdminParameterForEdit;
  muscles: BookMuscle[];
  initialSection: ParameterSection;
}

/** A parameter in five parts, one open at a time, saved together. */
export function ParameterEditor({ parameter, muscles, initialSection }: ParameterEditorProps) {
  const router = useRouter();
  const [saved, setSaved] = useState<ParameterValues>(() => parameterValues(parameter));
  const [values, setValues] = useState(saved);
  const [section, setSection] = useState(initialSection);
  const [openDrill, setOpenDrill] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  const dirty = values !== saved && JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedWarning(dirty);
  const mayLeave = () => confirmLeaving(dirty);
  const set = (changes: Partial<ParameterValues>) => setValues((current) => ({ ...current, ...changes }));

  const save = () => {
    // Everything is checked first: the three saves are separate.
    const checked = parameterPayload(values);
    if ("problem" in checked) {
      setSection(checked.problem.section);
      if (checked.problem.section === "drills") setOpenDrill(checked.problem.rowKey ?? null);
      toast.error(checked.problem.message);
      return;
    }
    const { base, drills, ages } = checked.payload;
    startSave(async () => {
      const baseResult = await updateParameter(parameter.id, base);
      if ("error" in baseResult) return void toast.error(baseResult.error);
      const drillsResult = await saveParameterDrills(parameter.id, drills);
      if ("error" in drillsResult) return void toast.error(drillsResult.error);
      const agesResult = await saveParameterAgeRows(parameter.id, ages);
      if ("error" in agesResult) return void toast.error(agesResult.error);

      const next = afterSave(values, drillsResult.drillIds);
      setSaved(next);
      setValues(next);
      toast.success("הפרמטר נשמר");
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <div>
        <Link
          href={`${BOOK_PATH}?category=${parameter.categoryId}`}
          onClick={(event) => {
            if (!mayLeave()) event.preventDefault();
          }}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground lg:min-h-8"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          ספר פיתוח
        </Link>
        <h1 className="break-words text-xl font-bold leading-snug lg:text-2xl">{values.name_he || "פרמטר ללא שם"}</h1>
      </div>

      <div className="space-y-3 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-5 lg:space-y-0">
        <div className="lg:sticky lg:top-20">
          <ParameterSectionNav values={values} open={section} onOpen={setSection} />
        </div>
        <div className="min-w-0 space-y-4">
          {section === "identity" && (
            <Card className="gap-4 p-4 lg:p-5">
              <h2 className="text-lg font-bold">זיהוי</h2>
              <div className="grid grid-cols-[minmax(0,1fr)_90px] gap-4">
                <TextField id="p-name" label="שם הפרמטר" value={values.name_he} onChange={(name_he) => set({ name_he })} disabled={saving} />
                <TextField id="p-number" label="מספר" type="number" value={values.number} onChange={(number) => set({ number })} disabled={saving} />
              </div>
              <TextField
                id="p-subtitle"
                label="כותרת משנה"
                value={values.subtitle_he}
                onChange={(subtitle_he) => set({ subtitle_he })}
                disabled={saving}
              />
              <div className="space-y-1.5">
                <Label>עמדות</Label>
                <PositionGroupPicker
                  value={{ isAllPositions: values.isAllPositions, positions: values.positions }}
                  onChange={(picked) => set(picked)}
                  disabled={saving}
                />
              </div>
            </Card>
          )}
          {section === "drills" && (
            <DrillsSection
              drills={values.drills}
              muscles={muscles}
              openKey={openDrill}
              disabled={saving}
              onOpen={setOpenDrill}
              onChange={(drills) => set({ drills })}
              mayLeave={mayLeave}
            />
          )}
          {section === "ages" && (
            <AgesSection
              unit={values.age_metric_label}
              onUnit={(age_metric_label) => set({ age_metric_label })}
              rows={values.ages}
              onChange={(ages) => set({ ages })}
              disabled={saving}
            />
          )}
          {section === "parents" && (
            <Card className="gap-4 p-4 lg:p-5">
              <h2 className="text-lg font-bold">להורים</h2>
              <AreaField
                id="p-report"
                label="טקסט לדוח"
                rows={3}
                placeholder="הסבר להורים, במילים פשוטות"
                value={values.report_text_he}
                onChange={(report_text_he) => set({ report_text_he })}
                disabled={saving}
              />
              <TextField
                id="p-highlight"
                label="משפט להדגשה"
                placeholder="משפט קצר שיופיע בולט"
                value={values.report_highlight_he}
                onChange={(report_highlight_he) => set({ report_highlight_he })}
                disabled={saving}
              />
            </Card>
          )}
          {section === "verbal" && (
            <Card className="gap-4 p-4 lg:p-5">
              <h2 className="text-lg font-bold">בעל פה</h2>
              <AreaField
                id="p-verbal"
                label="הסבר לשחקן"
                rows={3}
                value={values.verbal_text_he}
                onChange={(verbal_text_he) => set({ verbal_text_he })}
                disabled={saving}
              />
              <TextField
                id="p-tip"
                label="טיפ קצר"
                value={values.verbal_tip_he}
                onChange={(verbal_tip_he) => set({ verbal_tip_he })}
                disabled={saving}
              />
            </Card>
          )}
          {dirty && (
            <SaveBar
              saving={saving}
              onSave={save}
              onCancel={() => {
                setValues(saved);
                setOpenDrill(null);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
