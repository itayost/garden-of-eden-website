"use client";

import { useCallback, useMemo, useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { AlertTriangle, Star, UserPlus } from "lucide-react";
import {
  MAX_TRAINING_STARS,
  emptyCard,
  type ShiftReportFormData,
} from "@/lib/validations/shift-report";
import type { TrainerRoster } from "@/lib/shift-report/roster";
import type { ReportProblem } from "@/lib/shift-report/steps";
import { ChipToggle } from "./ChipToggle";
import { TraineeCardEditor } from "./TraineeCardEditor";
import { TraineeMultiSelect, type TraineeOption } from "./TraineeMultiSelect";
import { FieldError, errorId, fieldId, problemFor } from "./ReportFields";

interface StepTraineesProps {
  form: UseFormReturn<ShiftReportFormData>;
  roster: TrainerRoster;
  dayName: string;
  trainees: TraineeOption[];
  names: ReadonlyMap<string, string>;
  problems: readonly ReportProblem[];
  /** The day's calendar or the trainee list could not be read. */
  rosterFailed: boolean;
  traineesFailed: boolean;
}

function LoadNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

function joinTimes(times: readonly string[]): string {
  if (times.length <= 1) return times.join("");
  // A maqaf, not a hyphen: a hyphen beside digits flips "ו-18:00" in right-to-left text.
  return `${times.slice(0, -1).join(", ")} ו־${times[times.length - 1]}`;
}

/** Step 1: pick the trainees once (the calendar first), a card each, then the Training stars. */
export function StepTrainees({
  form,
  roster,
  dayName,
  trainees,
  names,
  problems,
  rosterFailed,
  traineesFailed,
}: StepTraineesProps) {
  const pickedIds = (useWatch({ control: form.control, name: "trainee_ids" }) as string[]) ?? [];
  const starIds = (useWatch({ control: form.control, name: "star_ids" }) as string[]) ?? [];
  const [openId, setOpenId] = useState<string | null>(null);
  // With nothing on the calendar the list is the only way in, so it starts open.
  const [searching, setSearching] = useState(roster.trainees.length === 0);
  const starsError = problemFor(problems, "stars");

  const nameOf = useCallback((id: string) => names.get(id) ?? "מתאמן", [names]);
  const rosterIds = useMemo(() => roster.trainees.map((t) => t.id), [roster]);

  // Cards follow the calendar's order, then the others in the order picked.
  const setPicked = useCallback(
    (picked: string[]) => {
      const ids = [...rosterIds.filter((id) => picked.includes(id)), ...picked.filter((id) => !rosterIds.includes(id))];
      form.setValue("trainee_ids", ids, { shouldDirty: true });
      for (const id of ids) {
        if (!form.getValues(`cards.${id}`)) form.setValue(`cards.${id}`, emptyCard());
      }
      const stars = form.getValues("star_ids").filter((id) => ids.includes(id));
      form.setValue("star_ids", stars, { shouldDirty: true });
    },
    [form, rosterIds],
  );

  const togglePicked = (id: string) =>
    setPicked(pickedIds.includes(id) ? pickedIds.filter((p) => p !== id) : [...pickedIds, id]);

  const toggleStar = (id: string) => {
    const next = starIds.includes(id) ? starIds.filter((s) => s !== id) : [...starIds, id];
    if (next.length <= MAX_TRAINING_STARS) form.setValue("star_ids", next, { shouldDirty: true });
  };

  const goToStars = () => {
    setOpenId(null);
    requestAnimationFrame(() =>
      document.getElementById("stars-heading")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const others = pickedIds.filter((id) => !rosterIds.includes(id));

  return (
    <div className="space-y-6">
      <section className="space-y-3" aria-labelledby="who-heading">
        <div>
          <h2 id="who-heading" className="text-base font-bold">
            את מי אימנת?
          </h2>
          {!rosterFailed && (
            <p className="text-sm text-muted-foreground">
              {roster.times.length > 0
                ? `מהיומן של ${dayName}: ${joinTimes(roster.times)}`
                : `אין לך אימונים ביומן של ${dayName}. אפשר לבחור מתאמנים מהרשימה.`}
            </p>
          )}
        </div>
        {rosterFailed && (
          <LoadNotice>
            לא הצלחנו לטעון את היומן של {dayName}.{" "}
            {traineesFailed ? "רעננו את הדף כדי לנסות שוב." : "אפשר לבחור מתאמנים מהרשימה, או לרענן את הדף."}
          </LoadNotice>
        )}
        <div className="flex flex-wrap gap-2">
          {roster.trainees.map((t) => (
            <ChipToggle key={t.id} pressed={pickedIds.includes(t.id)} onToggle={() => togglePicked(t.id)}>
              {t.full_name}
            </ChipToggle>
          ))}
          {others.map((id) => (
            <ChipToggle key={id} pressed onToggle={() => togglePicked(id)}>
              {nameOf(id)}
            </ChipToggle>
          ))}
          <button
            type="button"
            onClick={() => setSearching((s) => !s)}
            aria-expanded={searching}
            className="inline-flex min-h-11 items-center gap-1 rounded-full border border-dashed px-3.5 py-1.5 text-sm text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            מתאמן אחר
          </button>
        </div>
        {searching &&
          (traineesFailed ? (
            <LoadNotice>לא הצלחנו לטעון את רשימת המתאמנים. רעננו את הדף כדי לנסות שוב.</LoadNotice>
          ) : (
            <TraineeMultiSelect trainees={trainees} selected={pickedIds} onChange={setPicked} hideSelected />
          ))}
      </section>

      {pickedIds.length > 0 && (
        <section className="space-y-2" aria-label="כרטיסי המתאמנים">
          {pickedIds.map((id, i) => {
            const nextId = pickedIds[i + 1] ?? null;
            return (
              <TraineeCardEditor
                key={id}
                form={form}
                traineeId={id}
                name={nameOf(id)}
                position={`${i + 1} מתוך ${pickedIds.length}`}
                open={openId === id}
                onOpen={() => setOpenId(openId === id ? null : id)}
                nextName={nextId ? nameOf(nextId) : null}
                onNext={() => (nextId ? setOpenId(nextId) : goToStars())}
              />
            );
          })}
        </section>
      )}

      {pickedIds.length > 0 && (
        <section className="space-y-2" aria-labelledby="stars-heading">
          <div>
            <h2 id="stars-heading" className="flex scroll-mt-4 items-center gap-1.5 text-base font-bold">
              <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
              כוכבי האימון
            </h2>
            <p className="text-sm text-muted-foreground">
              1 עד 2 מתאמנים שבלטו היום. כוכב אימון לא שולח הודעה להורה.
            </p>
          </div>
          <div
            id={fieldId("stars")}
            role="group"
            aria-labelledby="stars-heading"
            aria-describedby={starsError ? errorId("stars") : undefined}
            tabIndex={-1}
            className="flex flex-wrap gap-2 rounded-lg outline-none"
          >
            {pickedIds.map((id) => {
              const on = starIds.includes(id);
              return (
                <ChipToggle
                  key={id}
                  pressed={on}
                  disabled={!on && starIds.length >= MAX_TRAINING_STARS}
                  onToggle={() => toggleStar(id)}
                >
                  {on && <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />}
                  {nameOf(id)}
                </ChipToggle>
              );
            })}
          </div>
          <FieldError field="stars" message={starsError} />
        </section>
      )}
    </div>
  );
}
