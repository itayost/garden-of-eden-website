"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveProgramTemplateAction } from "@/features/training-programs/lib/actions/program-templates";
import { templateDays } from "@/features/training-programs/lib/board-state";
import { lengthText, templatePlaces, type ProgramDraft, type ProgramFrame } from "@/lib/workouts/program-draft";
import { FormDialog } from "./FormDialog";
import { GoalField, NameField } from "./program-fields";

interface SaveProgramTemplateDialogProps {
  draft: ProgramDraft;
  frame: ProgramFrame;
  onClose: () => void;
}

/** Keeps the whole program for other players, as it is on the screen now. */
export function SaveProgramTemplateDialog({ draft, frame, onClose }: SaveProgramTemplateDialogProps) {
  const [name, setName] = useState(frame.name);
  const [goal, setGoal] = useState(frame.goal);
  const [tried, setTried] = useState(false);
  const [pending, startTransition] = useTransition();
  const places = templatePlaces(draft);
  const perWeek = Math.max(frame.trainingDays.length, ...places.map((place) => place.index + 1));

  const save = () => {
    setTried(true);
    if (!name.trim()) return;
    startTransition(async () => {
      const result = await saveProgramTemplateAction({
        id: null,
        name,
        goal,
        weeks: frame.weeks,
        daysPerWeek: perWeek,
        weekNotes: frame.weekNotes,
        startsFrom: frame.startsFrom,
        days: templateDays(places),
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("התבנית נשמרה, והיא מחכה תחת תבניות");
      onClose();
    });
  };

  return (
    <FormDialog
      title="שמירת התוכנית כתבנית"
      about={`${lengthText(frame.weeks, perWeek)}, ${places.length === 1 ? "אימון אחד בנוי" : `${places.length} אימונים בנויים`}. גם ההערות לשבועות נשמרות. התוכנית עצמה נשמרת בכפתור השמירה של המסך.`}
      submit="שמירה כתבנית"
      pending={pending}
      problem={tried && !name.trim() ? "צריך שם לתבנית" : null}
      onSubmit={save}
      onClose={onClose}
    >
      <NameField label="שם התבנית" value={name} onChange={setName} />
      <GoalField value={goal} onChange={setGoal} />
    </FormDialog>
  );
}
