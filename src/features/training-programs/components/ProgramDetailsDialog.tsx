"use client";

import { useState } from "react";
import { startOfWeek } from "@/lib/utils/schedule-week";
import { isValidDateString } from "@/lib/validations/common";
import type { ProgramFrame } from "@/lib/workouts/program-draft";
import { FormDialog } from "./FormDialog";
import { DaysField, GoalField, NameField, PerWeekField, StartField, StartsFromField, WeeksField, weeksOf } from "./program-fields";

interface ProgramDetailsDialogProps {
  frame: ProgramFrame;
  /** The weeks, and a template's workouts a week, that are built already: it gets no smaller. */
  built: { weeks: number; perWeek: number };
  /** A trainee's program has a date and weekdays; a template has neither. */
  dated: boolean;
  pending?: boolean;
  onApply: (frame: ProgramFrame) => void;
  onClose: () => void;
  aside?: React.ReactNode;
}

/** The details of an open program or template. They join the draft, and are stored with its next save. */
export function ProgramDetailsDialog({ frame, built, dated, pending, onApply, onClose, aside }: ProgramDetailsDialogProps) {
  const [name, setName] = useState(frame.name);
  const [goal, setGoal] = useState(frame.goal);
  const [startsOn, setStartsOn] = useState(frame.startsOn);
  const [weeksText, setWeeksText] = useState(String(frame.weeks));
  const [trainingDays, setTrainingDays] = useState(frame.trainingDays);
  const [startsFrom, setStartsFrom] = useState(frame.startsFrom);
  const [tried, setTried] = useState(false);

  const weeks = weeksOf(weeksText);
  const problem = (() => {
    if (!name.trim()) return dated ? "צריך שם לתוכנית" : "צריך שם לתבנית";
    if (weeks === null) return "כמה שבועות? בין 1 ל-16";
    if (weeks < built.weeks) return `יש אימונים בנויים עד שבוע ${built.weeks}. כדי לקצר, קודם מוחקים אותם`;
    if (!isValidDateString(startsOn)) return "צריך יום התחלה";
    if (built.weeks > 0 && startOfWeek(startsOn) !== startOfWeek(frame.startsOn))
      return "כבר יש אימונים בנויים, ולכן אפשר לשנות את ההתחלה רק בתוך השבוע הראשון";
    if (!dated && trainingDays.length < built.perWeek) return `אימון ${built.perWeek} כבר בנוי. כדי להוריד אותו, קודם מוחקים אותו`;
    if (trainingDays.length === 0) return "צריך לבחור לפחות יום אימון אחד";
    return null;
  })();

  const apply = () => {
    setTried(true);
    if (problem || weeks === null) return;
    onApply({ ...frame, name: name.trim(), goal: goal.trim(), startsOn, weeks, trainingDays, startsFrom });
  };

  return (
    <FormDialog
      title={dated ? "פרטי התוכנית" : "פרטי התבנית"}
      submit="אישור"
      pending={pending}
      problem={tried ? problem : null}
      onSubmit={apply}
      onClose={onClose}
      aside={aside}
    >
      <NameField label={dated ? "שם התוכנית" : "שם התבנית"} value={name} onChange={setName} />
      <GoalField value={goal} onChange={setGoal} />
      <div className={dated ? "grid grid-cols-2 gap-3" : ""}>
        {dated && <StartField value={startsOn} onChange={setStartsOn} />}
        <WeeksField value={weeksText} onChange={setWeeksText} />
      </div>
      {dated ? (
        <DaysField value={trainingDays} onChange={setTrainingDays} />
      ) : (
        // A template's workouts sit on its week's first days: workout 1 on Sunday, and so on.
        <PerWeekField value={trainingDays.length} onChange={(count) => setTrainingDays(Array.from({ length: count }, (_, day) => day))} />
      )}
      <StartsFromField value={startsFrom} choices={["sections", "blank"]} onChange={(key) => key !== "template" && setStartsFrom(key)} />
    </FormDialog>
  );
}
