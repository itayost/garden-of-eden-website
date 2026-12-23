"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { BackLink } from "@/components/admin/lists/BackLink";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { israelClock } from "@/lib/utils/israel-time";
import type { PlayerAssessment } from "@/types/assessment";
import { recordAssessment, updateAssessment } from "../lib/actions/record-assessment";
import {
  filledCount,
  FORM_SECTIONS,
  formChanges,
  lastValues,
  toFormValues,
  type AssessmentField,
  type FormValues,
} from "../lib/form-values";
import { FormSectionNav } from "./FormSectionNav";
import { SectionFields } from "./SectionFields";

interface AssessmentFormProps {
  userId: string;
  /** "מבדק חדש, עומר לוי". */
  title: string;
  today: string;
  /** The assessment being finished or corrected; null for a new one. */
  existing: PlayerAssessment | null;
  /** The assessments before this one, newest first. */
  earlier: PlayerAssessment[];
}

interface Saved {
  id: string | null;
  date: string;
  values: FormValues;
}

/**
 * One assessment, section by section in any order. Leaving a section saves
 * what changed in it, and the row is created by the first value that is saved.
 */
export function AssessmentForm({ userId, title, today, existing, earlier }: AssessmentFormProps) {
  const router = useRouter();
  const [saved, setSaved] = useState<Saved>({
    id: existing?.id ?? null,
    date: existing?.assessment_date ?? today,
    values: toFormValues(existing),
  });
  const [values, setValues] = useState(saved.values);
  const [date, setDate] = useState(saved.date);
  const [open, setOpen] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [problems, setProblems] = useState<Partial<Record<AssessmentField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [savedLine, setSavedLine] = useState<string | null>(null);

  const before = lastValues(earlier);
  const section = FORM_SECTIONS[open];
  const next = FORM_SECTIONS.at(open + 1);
  const home = `/admin/assessments/${userId}`;

  const change = (field: AssessmentField, value: string) => {
    setValues((now) => ({ ...now, [field]: value }));
    setProblems((now) => ({ ...now, [field]: undefined }));
  };

  /** Saves what moved; false when it was refused and the form stays where it is. */
  const save = async (): Promise<boolean> => {
    const { changes, problems: found } = formChanges(saved.values, values);
    setProblems(found);
    if (Object.keys(found).length > 0) {
      toast.error("יש ערך שצריך לתקן");
      return false;
    }
    if (date === "") {
      toast.error("צריך לבחור תאריך למבדק");
      return false;
    }
    const nothingTyped = Object.keys(changes).length === 0;
    // A date alone is not an assessment, so nothing is created for it.
    if (nothingTyped && (saved.id === null || date === saved.date)) return true;

    setSaving(true);
    try {
      const row = { ...changes, assessment_date: date } as Parameters<typeof updateAssessment>[1];
      const result = saved.id
        ? await updateAssessment(saved.id, row)
        : await recordAssessment({ ...row, assessment_date: date, user_id: userId });
      if (!result.success || !result.data) {
        toast.error(result.error ?? "שגיאה בשמירת המבדק");
        return false;
      }
      setSaved({ id: result.data.id, date, values });
      setSavedLine(`${section.title} נשמר ב-${israelClock(new Date())}`);
      return true;
    } catch (error) {
      console.error("Saving the assessment failed:", error);
      toast.error("שגיאה בשמירת המבדק, נסו שוב");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const goTo = async (index: number) => {
    setShowAll(false);
    if (index === open || !(await save())) return;
    setOpen(index);
    window.scrollTo({ top: 0 });
  };

  const finish = async () => {
    if (!(await save())) return;
    // `saved` is still the state before this save: no row then and nothing typed is no row now.
    if (saved.id === null && !hasAny(values)) {
      toast.info("לא הוזן כלום, אז לא נוצר מבדק");
    } else {
      toast.success("המבדק נשמר");
    }
    router.push(home);
    router.refresh();
  };

  const mainLabel = next ? `שמירה והמשך ל${next.title}` : "שמירה וסיום";
  const nav = <FormSectionNav values={values} open={open} disabled={saving} onOpen={(index) => void goTo(index)} />;

  return (
    <div className="space-y-4 max-lg:pb-24 lg:space-y-5">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <BackLink href={home}>חזרה לשחקן</BackLink>
          <h1 className="text-2xl font-extrabold leading-tight lg:text-[30px]">{title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Label htmlFor="assessment-date" className="whitespace-nowrap font-semibold">
            תאריך המבדק
          </Label>
          <Input
            id="assessment-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 w-44 rounded-xl border-forest/30 bg-card"
          />
        </div>
      </header>

      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-card px-3.5 py-2.5 text-start"
        >
          <span>
            <span className="block text-[17px] font-bold">{section.title}</span>
            <span className="text-[13.5px] text-muted-foreground">
              חלק {open + 1} מתוך {FORM_SECTIONS.length} · {filledCount(values, section)} מתוך {section.fields.length} מולאו
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold">
            כל החלקים
            <ChevronDown className="size-4" aria-hidden="true" />
          </span>
        </button>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {FORM_SECTIONS.map((one, index) => (
            <span
              key={one.key}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                index === open ? "bg-forest" : filledCount(values, one) === one.fields.length ? "bg-done-ink" : "bg-forest/15",
              )}
            />
          ))}
        </div>
        <Dialog open={showAll} onOpenChange={setShowAll}>
          <DialogContent className="max-w-md" aria-describedby={undefined}>
            <DialogHeader>
              <DialogTitle className="text-start">כל החלקים</DialogTitle>
            </DialogHeader>
            {nav}
          </DialogContent>
        </Dialog>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void (next ? goTo(open + 1) : finish());
        }}
        className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]"
      >
        <Card className="hidden p-2.5 lg:block">{nav}</Card>
        <Card className="gap-5 p-4 lg:p-5">
          <div className="max-lg:sr-only">
            <h2 className="text-[17px] font-bold">{section.title}</h2>
            {section.hint && <p className="mt-0.5 text-sm text-muted-foreground">{section.hint}</p>}
          </div>
          <SectionFields section={section} values={values} problems={problems} before={before} onChange={change} />
          <div className="flex items-center gap-2 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:border-forest/10 max-lg:bg-card max-lg:p-3 max-lg:pb-[max(env(safe-area-inset-bottom),0.75rem)] lg:border-t lg:border-forest/10 lg:pt-4">
            <Button
              type="button"
              variant="outline"
              size="tap"
              className="w-11 px-0 has-[>svg]:px-0 lg:hidden"
              disabled={saving || open === 0}
              onClick={() => void goTo(open - 1)}
              aria-label="החלק הקודם"
            >
              <ChevronRight aria-hidden="true" />
            </Button>
            <Button type="submit" variant="brand" size="tap" className="max-lg:flex-1" disabled={saving}>
              {saving ? "שומר..." : mainLabel}
            </Button>
            {next && (
              <Button type="button" variant="outline" size="tap" className="font-bold" disabled={saving} onClick={() => void finish()}>
                סיום
              </Button>
            )}
            {savedLine && (
              <p role="status" className="ms-auto text-sm text-muted-foreground max-lg:sr-only">
                {savedLine}
              </p>
            )}
          </div>
        </Card>
      </form>
    </div>
  );
}

const hasAny = (values: FormValues) => Object.values(values).some((value) => value.trim() !== "");
