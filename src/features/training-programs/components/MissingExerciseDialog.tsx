"use client";

import { useTransition } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SheetDialogContent } from "@/components/ui/sheet-dialog";
import { freshKey } from "@/features/workouts/components/blocks/fresh-key";
import { CategoryField } from "@/features/workouts/components/library/CategoryField";
import { emptyExercise } from "@/features/workouts/components/library/ExerciseForm";
import { FIELD_CLASS, FormField } from "@/features/workouts/components/library/FormField";
import { KindsField, PatternField } from "@/features/workouts/components/library/PropertyFields";
import { createExercise } from "@/features/workouts/lib/actions";
import { makeBuilderRow } from "@/lib/utils/session-import";
import { exerciseSchema, type ExerciseInput, type ExerciseParsed } from "@/lib/validations/workout-exercise";
import type { SessionBuilderRow } from "@/types/training-session";

interface MissingExerciseDialogProps {
  /** What was searched for and not found. */
  name: string;
  categories: readonly string[];
  letter: string;
  onAdd: (row: SessionBuilderRow) => void;
  onClose: () => void;
}

/** An exercise the library lacks: a few fields, and it goes to the library and straight into the block. */
export function MissingExerciseDialog({ name, categories, letter, onAdd, onClose }: MissingExerciseDialogProps) {
  const [pending, startTransition] = useTransition();
  const form = useForm<ExerciseInput, unknown, ExerciseParsed>({
    resolver: zodResolver(exerciseSchema),
    defaultValues: { ...emptyExercise(), name_he: name.trim() },
  });
  const { errors } = form.formState;

  const save = form.handleSubmit((values) =>
    startTransition(async () => {
      const result = await createExercise(values);
      if ("error" in result) {
        toast.error(Object.values(result.fieldErrors ?? {})[0]?.[0] ?? result.error);
        return;
      }
      onAdd(
        makeBuilderRow({
          key: freshKey(),
          exerciseId: result.exerciseId,
          exerciseName: values.name_he ?? values.name_en ?? "תרגיל",
          pattern: values.movement_pattern,
        }),
      );
      toast.success(`התרגיל נשמר במאגר ונוסף לבלוק ${letter}`);
      onClose();
    }),
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <SheetDialogContent dir="rtl">
        <DialogHeader className="px-4 pt-4 pb-3 text-start sm:px-6 sm:pt-6">
          <DialogTitle>תרגיל חדש למאגר</DialogTitle>
          <DialogDescription>נשמר במאגר ונכנס ישר לבלוק {letter}. סרטון והוראות אפשר להשלים אחר כך.</DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form
            noValidate
            className="flex min-h-0 flex-1 flex-col"
            // A portal's submit still bubbles through React to a form around the library.
            onSubmit={(event) => {
              event.stopPropagation();
              void save(event);
            }}
          >
            <fieldset disabled={pending} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4 sm:px-6">
              <FormField id="ex-name-he" label="שם בעברית" error={errors.name_he?.message}>
                <Input id="ex-name-he" className={FIELD_CLASS} {...form.register("name_he")} />
              </FormField>
              <CategoryField categories={categories} own={null} />
              <PatternField />
              <KindsField />
            </fieldset>
            <div className="border-t border-forest/10 px-4 py-3 sm:px-6">
              <Button type="submit" size="tap" className="w-full font-bold" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : <Plus />}
                הוספה לבלוק
              </Button>
            </div>
          </form>
        </FormProvider>
      </SheetDialogContent>
    </Dialog>
  );
}
