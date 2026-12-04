"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  emptyShiftReport,
  shiftReportSchema,
  type ShiftReportFormData,
} from "@/lib/validations/shift-report";
import { columnsToForm, formToColumns } from "@/lib/shift-report/report-columns";
import { stepOneProblem, stepTwoProblem } from "@/lib/shift-report/steps";
import type { TrainerRoster } from "@/lib/shift-report/roster";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFormDraft } from "@/features/form-drafts";
import type { TrainerShiftReport } from "@/types/database";
import { StepTrainees } from "./StepTrainees";
import { StepWrapUp } from "./StepWrapUp";
import { ReportDayPicker } from "./ReportDayPicker";
import type { TraineeOption } from "./TraineeMultiSelect";

export interface ReportDay {
  date: string;
  /** "היום", "אתמול, 3.12" or "יום ב׳, 30.11" */
  label: string;
  /** For "מהיומן של ...": "היום", "אתמול" or the label. */
  dayName: string;
  href: string;
}

interface ShiftReportFormProps {
  trainerId: string;
  trainerName: string;
  day: ReportDay;
  days: readonly ReportDay[];
  roster: TrainerRoster;
  trainees: TraineeOption[];
  /** Names of every trainee the form may show: the roster, the list, and the stored report. */
  names: ReadonlyArray<readonly [string, string]>;
  existingReport: TrainerShiftReport | null;
}

const STEPS = ["המתאמנים", "לסיום"] as const;

/** A Supabase PostgrestError is a plain object; only a few codes get their own message. */
function saveErrorMessage(error: unknown): string {
  if (error instanceof Error && !("code" in error)) return error.message;
  return "שגיאה בשמירת הדוח";
}

export function ShiftReportForm({
  trainerId,
  trainerName,
  day,
  days,
  roster,
  trainees,
  names,
  existingReport,
}: ShiftReportFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  // What stops the step, shown beside the buttons that were just pressed.
  const [problem, setProblem] = useState<string | null>(null);
  const nameMap = useMemo(() => new Map(names), [names]);

  const defaultValues = useMemo(
    () => (existingReport ? columnsToForm(existingReport) : emptyShiftReport(day.date)),
    [existingReport, day.date],
  );

  const form = useForm<ShiftReportFormData>({
    resolver: zodResolver(shiftReportSchema),
    defaultValues,
  });

  // One draft per report day, in the new form's shape (the old form's drafts
  // were under "shift-report" and are never read).
  const draft = useFormDraft(form, { formId: `shift-report-v2:${day.date}` }, defaultValues);

  // The day comes from the page, never from a restored draft.
  // Registered after useFormDraft so it runs after the draft restore.
  useEffect(() => {
    if (form.getValues("report_date") !== day.date) form.setValue("report_date", day.date);
  }, [form, day.date]);

  // Any change may fix the problem, so the message goes until the next press.
  useEffect(() => {
    const subscription = form.watch(() => setProblem(null));
    return () => subscription.unsubscribe();
  }, [form]);

  const goToStep = (next: number) => {
    setProblem(null);
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const save = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("נא להתחבר מחדש");

      const values = { ...form.getValues(), report_date: day.date };
      const row = {
        trainer_id: trainerId,
        trainer_name: trainerName,
        ...formToColumns(values, existingReport ?? {}),
      };
      // The (trainer_id, report_date) key makes a second save, or a report
      // another tab already filed for the day, update the same row.
      const { error } = await supabase
        .from("trainer_shift_reports")
        .upsert(row, { onConflict: "trainer_id,report_date" });
      if (error) throw error;
      return true;
    } catch (error: unknown) {
      console.error("Save shift report error:", error);
      toast.error(saveErrorMessage(error));
      return false;
    } finally {
      setSaving(false);
    }
  }, [form, day.date, trainerId, trainerName, existingReport]);

  // Step 1 is kept in the draft, not saved: a report is filed only once step 2
  // is answered, so an unfinished one never reads as "facility clean, nothing
  // happened" or clears the staff dashboard's missing-report task.
  const handleNext = () => {
    const found = stepOneProblem(form.getValues());
    if (found) {
      setProblem(found);
      return;
    }
    goToStep(1);
  };

  const handleFinish = async () => {
    if (saving) return;
    const values = form.getValues();
    const firstStep = stepOneProblem(values);
    if (firstStep) {
      goToStep(0);
      setProblem(firstStep);
      return;
    }
    const found = stepTwoProblem(values);
    if (found) {
      setProblem(found);
      return;
    }
    if (await save()) {
      draft.clearDraft();
      toast.success("הדוח נשלח");
      router.push("/admin/submissions?tab=shift-reports");
    }
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
      <div className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">{trainerName}</p>
          <ReportDayPicker day={day} days={days} onPick={(href) => router.push(href)} />
        </div>
        <ol className="grid grid-cols-2 gap-2" aria-label="שלבי הדוח">
          {STEPS.map((title, i) => (
            <li key={title} aria-current={i === step ? "step" : undefined} className="space-y-1">
              <span className={cn("block h-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
              <span className={cn("text-xs", i === step ? "font-semibold" : "text-muted-foreground")}>
                שלב {i + 1}: {title}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {step === 0 ? (
        <StepTrainees form={form} roster={roster} dayName={day.dayName} trainees={trainees} names={nameMap} />
      ) : (
        <StepWrapUp form={form} names={nameMap} />
      )}

      {problem && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
          {problem}
        </p>
      )}

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        {step === 0 ? (
          <span aria-hidden="true" />
        ) : (
          <Button type="button" variant="outline" onClick={() => goToStep(0)} disabled={saving} className="h-11">
            <ChevronRight className="me-2 h-4 w-4" aria-hidden="true" />
            הקודם
          </Button>
        )}
        {step === 0 ? (
          <Button type="button" onClick={handleNext} className="h-11 min-w-[120px]">
            המשך
            <ChevronLeft className="ms-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button type="button" onClick={handleFinish} disabled={saving} className="h-11 min-w-[120px]">
            {saving ? (
              <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="me-2 h-4 w-4" aria-hidden="true" />
            )}
            שליחת הדוח
          </Button>
        )}
      </div>
    </form>
  );
}
