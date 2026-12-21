"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { ClipboardList, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ONLINE_INTAKE } from "../../../../content/online-intake";
import { FormShell } from "@/components/forms/FormShell";
import { BrandProgress } from "@/components/ui/brand-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFormDraft } from "@/features/form-drafts";
import { isAsked, missingAnswers, stepQuestions, type IntakeContext } from "../lib/answers";
import { submitOnlineIntakeAction } from "../lib/actions/submit-intake";
import { effectiveBirthdate, needsParentSignature } from "../lib/signature";
import type { AnswerValue } from "../lib/types";
import { QuestionField } from "./QuestionField";

interface IntakeFormValues {
  answers: Record<string, AnswerValue>;
  playerName: string;
  parentName: string;
}

/** A copy without one key. */
const without = <T,>(record: Record<string, T>, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));

const DEFAULTS: IntakeFormValues = { answers: {}, playerName: "", parentName: "" };
const STEPS = ONLINE_INTAKE.steps;
/** The questionnaire's parts, then the declaration. */
const LAST = STEPS.length;

interface IntakeFormProps {
  /** The signed-in trainee: the draft is kept per account, so a shared phone never shows another child's answers. */
  userId: string;
  /** The profile's birth date; when known the form does not ask it. */
  birthdate: string | null;
  /** Today in Israel, from the server, for the parent rule. */
  today: string;
}

export function IntakeForm({ userId, birthdate, today }: IntakeFormProps) {
  const router = useRouter();
  const form = useForm<IntakeFormValues>({ defaultValues: DEFAULTS });
  const draft = useFormDraft(form, { formId: `online-intake-${ONLINE_INTAKE.version}-${userId}` }, DEFAULTS);
  const [step, setStep] = useState(0);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [signError, setSignError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // eslint-disable-next-line react-hooks/incompatible-library
  const values = form.watch();
  const answers = values.answers ?? {};
  const context: IntakeContext = { hasBirthdate: birthdate !== null, today };
  const parentNeeded = needsParentSignature(effectiveBirthdate(birthdate, answers), today);

  const setAnswer = (id: string, value: AnswerValue | undefined) => {
    const rest = without(answers, id);
    form.setValue("answers", value === undefined ? rest : { ...rest, [id]: value }, { shouldDirty: true });
    if (problems[id]) setProblems((shown) => without(shown, id));
  };

  const goTo = (next: number) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const next = () => {
    const missing = missingAnswers(stepQuestions(STEPS[step]), answers, context);
    if (missing.length > 0) {
      setProblems(Object.fromEntries(missing.map((p) => [p.questionId, p.message])));
      document.querySelector(`[data-question="${missing[0].questionId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setProblems({});
    goTo(step + 1);
  };

  const submit = () =>
    startTransition(async () => {
      setSignError(null);
      const result = await submitOnlineIntakeAction({
        answers,
        playerName: values.playerName,
        parentName: parentNeeded ? values.parentName : "",
      });
      if ("error" in result) {
        const at = result.questionId ? STEPS.findIndex((s) => stepQuestions(s).some((q) => q.id === result.questionId)) : -1;
        if (at >= 0 && result.questionId) {
          setProblems({ [result.questionId]: result.error });
          goTo(at);
        } else {
          setSignError(result.error);
        }
        toast.error(result.error);
        return;
      }
      draft.clearDraft();
      toast.success("השאלון נשלח");
      router.refresh();
    });

  return (
    <FormShell icon={ClipboardList} title="שאלון קליטה" description="כדי שנבנה לך תוכנית שמתאימה בדיוק לך" duration="20 דקות">
      <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
        חלק {step + 1} מתוך {LAST + 1}
      </p>
      <BrandProgress value={step + 1} max={LAST + 1} size="sm" className="mb-6" label="התקדמות בשאלון" />

      {step === 0 && (
        <div className="mb-6 space-y-2 rounded-xl bg-chip p-4 text-sm leading-relaxed text-forest">
          {ONLINE_INTAKE.intro.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}

      {step < LAST ? (
        <div className="space-y-8">
          <h2 className="text-xl font-extrabold text-forest">{STEPS[step].title}</h2>
          {STEPS[step].sections.map((section) => (
            <section key={section.id} className="space-y-5">
              <h3 className="text-lg font-semibold">{section.title}</h3>
              {section.intro && <p className="text-sm text-muted-foreground">{section.intro}</p>}
              {section.questions
                .filter((q) => isAsked(q, answers, context))
                .map((q) => (
                  <QuestionField key={q.id} question={q} value={answers[q.id]} problem={problems[q.id]} onChange={(v) => setAnswer(q.id, v)} />
                ))}
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold text-forest">הצהרה</h2>
          <p className="rounded-xl border border-forest/15 bg-chip p-4 text-sm font-medium text-forest">{ONLINE_INTAKE.declaration}</p>
          <label className="block space-y-1.5">
            <span className="font-medium">השם המלא שלך, כחתימה</span>
            <Input {...form.register("playerName")} autoComplete="name" maxLength={120} />
          </label>
          {parentNeeded && (
            <label className="block space-y-1.5">
              <span className="font-medium">שם ההורה, כחתימה (מתחת לגיל 18)</span>
              <Input {...form.register("parentName")} maxLength={120} />
            </label>
          )}
          <p className="text-xs text-muted-foreground">הקלדת השם מהווה חתימה דיגיטלית על ההצהרה.</p>
          {signError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {signError}
            </p>
          )}
        </div>
      )}

      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <Button type="button" variant="soft" size="tap" onClick={() => goTo(step - 1)} disabled={pending}>
            הקודם
          </Button>
        )}
        {step < LAST ? (
          <Button type="button" variant="brand" size="tap" className="flex-1" onClick={next}>
            הבא
          </Button>
        ) : (
          <Button type="button" variant="brand" size="tap" className="flex-1" onClick={submit} disabled={pending}>
            {pending && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            שליחת השאלון
          </Button>
        )}
      </div>
    </FormShell>
  );
}
