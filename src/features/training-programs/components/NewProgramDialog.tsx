"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { defaultDays, meansText } from "@/features/training-programs/lib/board-state";
import { openProgramAction } from "@/features/training-programs/lib/actions/programs";
import type { ProgramTemplateSummary, TrainingMeans } from "@/features/training-programs/lib/types";
import { isValidDateString } from "@/lib/validations/common";
import { lengthText, perWeekText, weeksText } from "@/lib/workouts/program-draft";
import { FormDialog } from "./FormDialog";
import { DaysField, GoalField, NameField, StartField, StartsFromField, WeeksField, weeksOf, type StartChoice } from "./program-fields";

interface NewProgramDialogProps {
  traineeId: string;
  /** The trainee's first name. */
  name: string;
  means: TrainingMeans;
  startsOn: string;
  templates: readonly ProgramTemplateSummary[];
  /** The program was opened; it starts on this day. */
  onOpened: (startsOn: string) => void;
  onClose: () => void;
}

/** What opening a program from a template did, in words. */
export function openedText({ built, skipped }: { built: number; skipped: number }): string {
  const workouts = built === 0 ? "התוכנית נפתחה" : built === 1 ? "התוכנית נפתחה עם אימון אחד" : `התוכנית נפתחה עם ${built} אימונים`;
  if (skipped === 0) return workouts;
  return `${workouts}. ${skipped === 1 ? "אימון אחד לא נבנה" : `${skipped} אימונים לא נבנו`}, כי היום שלהם כבר בנוי או לפני ההתחלה`;
}

/** A new program for one trainee: what it is, when, and what its days open with. */
export function NewProgramDialog({ traineeId, name, means, startsOn, templates, onOpened, onClose }: NewProgramDialogProps) {
  const [values, setValues] = useState({ name: "", goal: "", startsOn, weeks: "4" });
  const [days, setDays] = useState<number[]>(() => defaultDays(means));
  const [from, setFrom] = useState<StartChoice>("sections");
  const [templateId, setTemplateId] = useState("");
  const [tried, setTried] = useState(false);
  const [pending, startTransition] = useTransition();

  const set = (field: keyof typeof values) => (value: string) => setValues((now) => ({ ...now, [field]: value }));
  const template = from === "template" ? templates.find((one) => one.id === templateId) : undefined;
  const weeks = template?.weeks ?? weeksOf(values.weeks);

  const problem = (() => {
    if (!values.name.trim()) return "צריך שם לתוכנית";
    if (!isValidDateString(values.startsOn)) return "צריך יום התחלה";
    if (weeks === null) return "כמה שבועות? בין 1 ל-16";
    if (days.length === 0) return "צריך לבחור לפחות יום אימון אחד";
    if (from === "template" && !template) return "צריך לבחור תבנית";
    if (template && template.daysPerWeek !== days.length) return `בתבנית יש ${perWeekText(template.daysPerWeek)}. צריך לבחור מספר ימים זהה`;
    return null;
  })();

  const pickTemplate = (id: string) => {
    setTemplateId(id);
    const picked = templates.find((one) => one.id === id);
    if (!picked) return;
    // What the template already says; a name or a goal the coach typed stays.
    setValues((now) => ({ ...now, name: now.name || picked.name, goal: now.goal || picked.goal, weeks: String(picked.weeks) }));
  };

  const open = () => {
    setTried(true);
    if (problem || weeks === null) return;
    startTransition(async () => {
      const result = await openProgramAction({
        traineeId,
        name: values.name,
        goal: values.goal,
        startsOn: values.startsOn,
        weeks,
        trainingDays: days,
        startsFrom: from === "blank" ? "blank" : "sections",
        templateId: template?.id ?? null,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(openedText(result.data));
      onOpened(result.data.startsOn);
    });
  };

  return (
    <FormDialog
      title={`תוכנית חדשה ל${name}`}
      submit="פתיחת התוכנית"
      pending={pending}
      problem={tried ? problem : null}
      onSubmit={open}
      onClose={onClose}
    >
      <NameField label="שם התוכנית" value={values.name} onChange={set("name")} />
      <GoalField value={values.goal} onChange={set("goal")} />
      <div className="grid grid-cols-2 gap-3">
        <StartField value={values.startsOn} onChange={set("startsOn")} />
        {template ? (
          <div className="space-y-1.5">
            <p className="text-sm font-medium leading-none">כמה שבועות</p>
            <p className="flex h-11 items-center text-sm text-muted-foreground">{weeksText(template.weeks)}, לפי התבנית</p>
          </div>
        ) : (
          <WeeksField value={values.weeks} onChange={set("weeks")} />
        )}
      </div>
      <DaysField value={days} onChange={setDays} hint={meansText(means)} />
      <StartsFromField value={from} choices={templates.length > 0 ? ["sections", "template", "blank"] : ["sections", "blank"]} onChange={setFrom}>
        <Select dir="rtl" value={templateId} onValueChange={pickTemplate}>
          <SelectTrigger aria-label="איזו תבנית" className="w-full rounded-xl data-[size=default]:h-11">
            <SelectValue placeholder="איזו תבנית?" />
          </SelectTrigger>
          <SelectContent>
            {templates.map((one) => (
              <SelectItem key={one.id} value={one.id}>
                {one.name} ({lengthText(one.weeks, one.daysPerWeek)})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </StartsFromField>
    </FormDialog>
  );
}
