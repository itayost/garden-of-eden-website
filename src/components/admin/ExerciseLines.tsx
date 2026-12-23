import { Fragment } from "react";
import type { RosterExercise } from "@/lib/schedule/roster-exercise";

/** "3×10" keeps its order inside Hebrew text; a part with Hebrew words reads right to left as it is. */
function TargetPart({ part }: { part: string }) {
  return /[\u0590-\u05FF]/.test(part) ? <>{part}</> : <span dir="ltr">{part}</span>;
}

/** What a trainee was given in one session: each exercise with its target and the coach's note. */
export function ExerciseLines({ exercises }: { exercises: readonly RosterExercise[] }) {
  return (
    <ol className="space-y-1.5">
      {exercises.map((exercise, index) => (
        <li key={exercise.id} className="flex gap-2 text-sm">
          <span className="w-4 shrink-0 text-xs tabular-nums text-muted-foreground">{index + 1}.</span>
          <span className="min-w-0">
            <span className="font-medium">{exercise.name}</span>
            {exercise.target && (
              <span className="ms-2 text-xs tabular-nums text-muted-foreground">
                {exercise.target.split(" · ").map((part, i) => (
                  <Fragment key={i}>
                    {i > 0 && " · "}
                    <TargetPart part={part} />
                  </Fragment>
                ))}
              </span>
            )}
            {exercise.notes && <span className="block text-xs italic text-muted-foreground">{exercise.notes}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
