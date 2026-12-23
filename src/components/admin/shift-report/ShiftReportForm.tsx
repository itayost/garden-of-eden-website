"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Check, ChevronLeft, ChevronRight, Loader2, RotateCw } from "lucide-react";
import { toast } from "sonner";
import {
  emptyShiftReport,
  shiftReportSchema,
  type ShiftReportFormData,
} from "@/lib/validations/shift-report";
import { columnsToForm } from "@/lib/shift-report/report-columns";
import { stepOneProblems, stepTwoProblems, type ReportProblem } from "@/lib/shift-report/steps";
import type { TrainerRoster } from "@/lib/shift-report/roster";
import { saveShiftReportAction, type SaveShiftReportCode } from "@/lib/actions/shift-report";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFormDraft } from "@/features/form-drafts";
import type { TrainerShiftReport } from "@/types/database";
import { StepTrainees } from "./StepTrainees";
import { StepWrapUp } from "./StepWrapUp";
import { ReportDayPicker } from "./ReportDayPicker";
import { fieldId } from "./ReportFields";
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
  trainerName: string;
  day: ReportDay;
  days: readonly ReportDay[];
  roster: TrainerRoster;
  trainees: TraineeOption[];
  /** Names of every trainee the form may show: the roster, the list, and the stored report. */
  names: ReadonlyArray<readonly [string, string]>;
  existingReport: TrainerShiftReport | null;
  /** The day's calendar or the trainee list could not be read. */
  rosterFailed: boolean;
  traineesFailed: boolean;
}

const STEPS = ["המתאמנים", "לסיום"] as const;

type SaveFailure = { code: SaveShiftReportCode | "offline"; message: string };

const OFFLINE: SaveFailure = {
  code: "offline",
  message: "אין חיבור לאינטרנט. הדוח שמור כטיוטה במכשיר, אפשר לנסות שוב כשהחיבור יחזור.",
};

function problemsOf(step: number, values: ShiftReportFormData): ReportProblem[] {
  return step === 0 ? stepOneProblems(values) : stepTwoProblems(values);
}

/** Bring a field with a problem into view and put the keyboard on it. */
function focusField(problem: ReportProblem | undefined) {
  if (!problem) return;
  // After the render that shows it (the step may have just changed).
  setTimeout(() => {
    const el = document.getElementById(fieldId(problem.field));
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const target = el.matches("textarea, input")
      ? el
      : (el.querySelector<HTMLElement>('[tabindex="0"], textarea, input, button:not([disabled])') ?? el);
    target.focus({ preventScroll: true });
  }, 0);
}

export function ShiftReportForm({
  trainerName,
  day,
  days,
  roster,
  trainees,
  names,
  existingReport,
  rosterFailed,
  traineesFailed,
}: ShiftReportFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  // Problems show once a button of their step was pressed, then follow every
  // change, so each one goes as soon as it is fixed.
  const [checkedStep, setCheckedStep] = useState<number | null>(null);
  const [problems, setProblems] = useState<ReportProblem[]>([]);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const nameMap = useMemo(
    () => new Map<string, string>([...trainees.map((t): [string, string] => [t.id, t.full_name || "ללא שם"]), ...names]),
    [trainees, names],
  );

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
  // A draft older than the filed report (written on another device, or before
  // a later edit) is dropped rather than restored over it.
  const filedAt = existingReport?.updated_at ? Date.parse(existingReport.updated_at) : undefined;
  const draft = useFormDraft(
    form,
    { formId: `shift-report-v2:${day.date}`, staleBefore: Number.isNaN(filedAt) ? undefined : filedAt },
    defaultValues,
  );

  // The day comes from the page, never from a restored draft.
  // Registered after useFormDraft so it runs after the draft restore.
  useEffect(() => {
    if (form.getValues("report_date") !== day.date) form.setValue("report_date", day.date);
  }, [form, day.date]);

  useEffect(() => {
    if (checkedStep === null) return;
    const subscription = form.watch(() => setProblems(problemsOf(checkedStep, form.getValues())));
    return () => subscription.unsubscribe();
  }, [form, checkedStep]);

  const goToStep = (next: number) => {
    setCheckedStep(null);
    setProblems([]);
    setFailure(null);
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  /** Shows a step's problems, opening that step; true when there are none. */
  const checkStep = (target: number, values: ShiftReportFormData): boolean => {
    const found = problemsOf(target, values);
    if (found.length === 0) return true;
    if (target !== step) setStep(target);
    setCheckedStep(target);
    setProblems(found);
    focusField(found[0]);
    return false;
  };

  // Step 1 is kept in the draft, not saved: a report is filed only once step 2
  // is answered, so an unfinished one never reads as "facility clean, nothing
  // happened" or clears the staff dashboard's missing-report task.
  const handleNext = () => {
    if (checkStep(0, form.getValues())) goToStep(1);
  };

  const handleFinish = async () => {
    if (saving || sent) return;
    setFailure(null);
    const current = form.getValues();
    // Only the picked trainees' cards are sent; an unpicked one stays in the form.
    const values = {
      ...current,
      report_date: day.date,
      cards: Object.fromEntries(current.trainee_ids.flatMap((id) => (current.cards[id] ? [[id, current.cards[id]]] : []))),
    };
    if (!checkStep(0, values) || !checkStep(1, values)) return;

    setSaving(true);
    try {
      const result = await saveShiftReportAction(values);
      if (result.success) {
        setSent(true);
        draft.clearDraft();
        toast.success("הדוח נשלח");
        router.push("/admin/submissions?tab=shift-reports");
        return;
      }
      setFailure({ code: result.code, message: result.message });

    } catch (error: unknown) {
      // The request itself failed: no connection, or the server did not answer.
      console.error("Save shift report error:", error);
      setFailure(
        typeof navigator !== "undefined" && !navigator.onLine
          ? OFFLINE
          : { code: "failed", message: "לא הצלחנו להגיע לשרת. הדוח שמור כטיוטה במכשיר, נסו שוב בעוד רגע." },
      );
    } finally {
      setSaving(false);
    }
  };

  const loginHref = `/auth/login?redirect=${encodeURIComponent(day.href)}`;

  return (
    <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-6">
      <div className="space-y-3 rounded-2xl border border-forest/10 bg-card p-4">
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
        <StepTrainees
          form={form}
          roster={roster}
          dayName={day.dayName}
          trainees={trainees}
          names={nameMap}
          problems={problems}
          rosterFailed={rosterFailed}
          traineesFailed={traineesFailed}
        />
      ) : (
        <StepWrapUp form={form} names={nameMap} problems={problems} />
      )}

      {failure && (
        <div
          role="alert"
          className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
        >
          <p className="flex items-start gap-2 font-medium">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {failure.message}
          </p>
          {(failure.code === "failed" || failure.code === "offline") && (
            <Button type="button" variant="outline" size="sm" onClick={handleFinish} disabled={saving} className="h-10">
              <RotateCw className="me-2 h-4 w-4" aria-hidden="true" />
              לנסות שוב
            </Button>
          )}
          {failure.code === "signed_out" && (
            <Button asChild variant="outline" size="sm" className="h-10">
              <Link href={loginHref}>להתחבר שוב</Link>
            </Button>
          )}
          {failure.code === "out_of_window" && days[0] && (
            <Button asChild variant="outline" size="sm" className="h-10">
              <Link href={days[0].href}>לדוח של היום</Link>
            </Button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        {step === 0 ? (
          <span aria-hidden="true" />
        ) : (
          <Button type="button" variant="outline" onClick={() => goToStep(0)} disabled={saving || sent} className="h-11">
            <ChevronRight className="me-2 h-4 w-4" aria-hidden="true" />
            הקודם
          </Button>
        )}
        {step === 0 ? (
          <Button type="button" variant="brand" onClick={handleNext} className="h-11 min-w-[120px]">
            המשך
            <ChevronLeft className="ms-2 h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="brand"
            onClick={handleFinish}
            disabled={saving || sent}
            aria-busy={saving}
            className="h-11 min-w-[120px]"
          >
            {saving || sent ? (
              <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="me-2 h-4 w-4" aria-hidden="true" />
            )}
            {saving ? "שולח..." : "שליחת הדוח"}
          </Button>
        )}
      </div>
    </form>
  );
}
