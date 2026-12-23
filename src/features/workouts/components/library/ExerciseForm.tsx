"use client";

import { useEffect, useTransition } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { numText } from "@/lib/utils/performance-profile";
import { exerciseSchema, type ExerciseInput, type ExerciseParsed } from "@/lib/validations/workout-exercise";
import type { Equipment } from "@/types/equipment";
import { createExercise, deleteExercise, updateExercise } from "@/features/workouts/lib/actions";
import type { WorkoutExercise } from "@/features/workouts/lib/types";
import { CategoryField } from "./CategoryField";
import { DefaultsFields } from "./DefaultsFields";
import { exerciseName } from "./ExerciseList";
import { FIELD_CLASS, FormField } from "./FormField";
import { KindsField, LevelField, MachineField, PatternField } from "./PropertyFields";

interface ExerciseFormProps {
  /** Null for a new one. */
  exercise: WorkoutExercise | null;
  categories: readonly string[];
  machines: readonly Equipment[];
  /** Whether something was changed and not saved yet. */
  onDirty: (dirty: boolean) => void;
  onClose: () => void;
  /** Saved or deleted: the list is to be read again. */
  onSaved: () => void;
}

const formValues = (exercise: WorkoutExercise | null): ExerciseInput => ({
  main_category: exercise?.mainCategory ?? "",
  name_he: exercise?.nameHe ?? "",
  name_en: exercise?.nameEn ?? "",
  movement_pattern: exercise?.movementPattern ?? null,
  level: exercise?.level ?? null,
  equipment_kinds: exercise?.equipmentKinds ?? [],
  equipment_id: exercise?.equipmentId ?? null,
  cues_he: exercise?.cuesHe ?? "",
  goal_he: exercise?.goalHe ?? "",
  video_url: exercise?.videoUrl ?? "",
  default_sets: numText(exercise?.defaultSets),
  default_reps_he: exercise?.defaultRepsHe ?? "",
  default_load_he: exercise?.defaultLoadHe ?? "",
  default_tempo: exercise?.defaultTempo ?? "",
  default_rest_seconds: numText(exercise?.defaultRestSeconds),
  default_reps: numText(exercise?.defaultReps),
  default_weight_kg: numText(exercise?.defaultWeightKg),
  default_duration_seconds: numText(exercise?.defaultDurationSeconds),
  default_distance_m: numText(exercise?.defaultDistanceM),
});

/** The form of an exercise nobody saved yet. */
export const emptyExercise = () => formValues(null);

/** One exercise, edited beside the library. */
export function ExerciseForm({ exercise, categories, machines, onDirty, onClose, onSaved }: ExerciseFormProps) {
  const [pending, startTransition] = useTransition();
  const form = useForm<ExerciseInput, unknown, ExerciseParsed>({
    resolver: zodResolver(exerciseSchema),
    defaultValues: formValues(exercise),
  });
  const { errors, isDirty } = form.formState;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);

  // Linked to a machine from the list while open here: only that field moves, other edits stay.
  const equipmentId = exercise?.equipmentId ?? null;
  const { resetField } = form;
  useEffect(() => resetField("equipment_id", { defaultValue: equipmentId }), [equipmentId, resetField]);

  const save = form.handleSubmit(
    (values) =>
      startTransition(async () => {
        const result = exercise ? await updateExercise(exercise.id, values) : await createExercise(values);
        if ("error" in result) {
          toast.error(Object.values(result.fieldErrors ?? {})[0]?.[0] ?? result.error);
          return;
        }
        toast.success(exercise ? "התרגיל עודכן" : "התרגיל נוסף למאגר");
        onSaved();
      }),
    () => toast.error("יש שדה שצריך לתקן"),
  );

  return (
    <Card className="gap-0 p-4 lg:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold leading-snug">{exercise ? exerciseName(exercise) : "תרגיל חדש"}</h2>
        <Button variant="ghost" size="icon" className="-mt-1 max-lg:hidden" aria-label="סגירה בלי לשמור" onClick={onClose} disabled={pending}>
          <X aria-hidden="true" />
        </Button>
      </div>

      <FormProvider {...form}>
        <form onSubmit={save} noValidate>
          <fieldset disabled={pending} className="min-w-0 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
              <FormField id="ex-name-he" label="שם בעברית" error={errors.name_he?.message}>
                <Input id="ex-name-he" className={FIELD_CLASS} {...form.register("name_he")} />
              </FormField>
              <FormField id="ex-name-en" label="שם באנגלית" error={errors.name_en?.message}>
                <Input id="ex-name-en" dir="ltr" className={FIELD_CLASS} {...form.register("name_en")} />
              </FormField>
            </div>
            <CategoryField categories={categories} own={exercise?.mainCategory ?? null} />
            <PatternField />
            <LevelField />
            <KindsField />
            <MachineField machines={machines} />
            <DefaultsFields machines={machines} />
            <FormField id="ex-cues" label="איך מבצעים" error={errors.cues_he?.message}>
              <Textarea id="ex-cues" rows={3} className="rounded-xl" {...form.register("cues_he")} />
            </FormField>
            <FormField id="ex-video" label="קישור לסרטון (YouTube או Vimeo)" error={errors.video_url?.message}>
              <Input id="ex-video" type="url" inputMode="url" dir="ltr" className={FIELD_CLASS} {...form.register("video_url")} />
            </FormField>
            <FormField id="ex-goal" label="מטרת התרגיל" error={errors.goal_he?.message}>
              <Textarea id="ex-goal" rows={2} className="min-h-11 rounded-xl" {...form.register("goal_he")} />
            </FormField>

            <div className="flex items-center justify-between gap-2 pt-1">
              {exercise ? (
                <DeleteConfirmDialog
                  title={`מחיקת תרגיל: ${exerciseName(exercise)}`}
                  description="התרגיל יימחק מהמאגר ואי אפשר לשחזר אותו. תרגיל שנמצא באימון, בתבנית או בתוכנית לא יימחק."
                  successMessage="התרגיל נמחק"
                  errorMessage="שגיאה במחיקת התרגיל"
                  onDelete={() => deleteAsResult(exercise.id)}
                  onSuccess={onSaved}
                  trigger={
                    <Button type="button" variant="ghost" size="tap" className="font-bold text-destructive hover:text-destructive">
                      <Trash2 aria-hidden="true" />
                      מחיקה
                    </Button>
                  }
                />
              ) : (
                <Button type="button" variant="ghost" size="tap" onClick={onClose}>
                  ביטול
                </Button>
              )}
              <Button type="submit" size="tap" className="min-w-28 font-bold">
                {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                שמירה
              </Button>
            </div>
          </fieldset>
        </form>
      </FormProvider>
    </Card>
  );
}

async function deleteAsResult(id: string): Promise<{ error: string } | { success: true }> {
  const result = await deleteExercise(id);
  return "error" in result ? { error: result.error } : { success: true };
}
