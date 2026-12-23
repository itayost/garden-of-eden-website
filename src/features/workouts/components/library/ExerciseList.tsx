import { QrCode } from "lucide-react";
import { LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  equipmentKindsText,
  EXERCISE_LEVELS,
  guidanceText,
  MOVEMENT_PATTERNS,
} from "@/features/workouts/lib/exercise-options";
import type { WorkoutExercise } from "@/features/workouts/lib/types";

export const exerciseRowId = (id: string) => `exercise-${id}`;

export const exerciseName = (exercise: WorkoutExercise) => exercise.nameHe ?? exercise.nameEn ?? "ללא שם";

interface ExerciseListProps {
  rows: readonly WorkoutExercise[];
  openId: string | null;
  ticked: readonly string[];
  onTick: (ids: string[]) => void;
  onOpen: (exercise: WorkoutExercise) => void;
  /** The form is open beside: the last column waits for a wide screen. */
  compact: boolean;
}

/** One page of the library: a table on a computer, rows on a phone. */
export function ExerciseList({ rows, openId, ticked, onTick, onOpen, compact }: ExerciseListProps) {
  const allTicked = rows.every((row) => ticked.includes(row.id));
  const tick = (id: string) => onTick(ticked.includes(id) ? ticked.filter((other) => other !== id) : [...ticked, id]);
  const wideOnly = compact && "hidden xl:table-cell";

  return (
    <>
      <Table className={cn("hidden lg:table", LIST_TABLE_CLASS)}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                checked={allTicked}
                onCheckedChange={() => onTick(allTicked ? [] : rows.map((row) => row.id))}
                aria-label="בחירת כל התרגילים בעמוד"
              />
            </TableHead>
            <TableHead>תרגיל</TableHead>
            <TableHead>קטגוריה ודפוס</TableHead>
            <TableHead className={cn(wideOnly)}>ציוד</TableHead>
            <TableHead>רמה</TableHead>
            <TableHead className={cn(wideOnly)}>סרטון והוראות</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((exercise) => (
            <TableRow
              key={exercise.id}
              data-state={exercise.id === openId ? "selected" : undefined}
              className="cursor-pointer data-[state=selected]:bg-chip"
              onClick={() => onOpen(exercise)}
            >
              <TableCell onClick={(event) => event.stopPropagation()}>
                <Tick exercise={exercise} ticked={ticked.includes(exercise.id)} onTick={() => tick(exercise.id)} />
              </TableCell>
              <TableCell className="whitespace-normal py-2">
                <button
                  type="button"
                  className="block text-start font-bold outline-none focus-visible:underline"
                  aria-label={`עריכת ${exerciseName(exercise)}`}
                >
                  {exerciseName(exercise)}
                </button>
                {exercise.nameHe && exercise.nameEn && (
                  <bdi dir="ltr" className="block text-start text-[13px] text-muted-foreground rtl:text-right">
                    {exercise.nameEn}
                  </bdi>
                )}
              </TableCell>
              <TableCell className="py-2">
                {exercise.mainCategory}
                <span className="block text-[13px] text-muted-foreground">{patternText(exercise)}</span>
              </TableCell>
              <TableCell className={cn("whitespace-normal py-2", wideOnly)}>
                <Equipment exercise={exercise} />
              </TableCell>
              <TableCell>{levelText(exercise)}</TableCell>
              <TableCell className={cn(wideOnly)}>
                <Guidance exercise={exercise} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <ul className="divide-y divide-forest/10 lg:hidden">
        {rows.map((exercise) => (
          <li key={exercise.id} id={exerciseRowId(exercise.id)} className="flex items-start">
            <div className="flex size-11 shrink-0 items-center justify-center pt-1">
              <Tick exercise={exercise} ticked={ticked.includes(exercise.id)} onTick={() => tick(exercise.id)} />
            </div>
            <button
              type="button"
              onClick={() => onOpen(exercise)}
              aria-label={`עריכת ${exerciseName(exercise)}`}
              className="min-w-0 flex-1 space-y-0.5 py-3 pe-4 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="block font-bold">{exerciseName(exercise)}</span>
              <span className="block text-[13px] text-muted-foreground">
                {[exercise.mainCategory, exercise.movementPattern && patternText(exercise)].filter(Boolean).join(" · ")}
              </span>
              <span className="block text-[13px] text-muted-foreground">
                {[
                  exercise.equipmentName ?? equipmentKindsText(exercise.equipmentKinds),
                  exercise.level && levelText(exercise),
                  exercise.videoUrl || exercise.cuesHe ? guidanceText(exercise) : "בלי סרטון והוראות",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

const patternText = ({ movementPattern }: WorkoutExercise) =>
  movementPattern ? MOVEMENT_PATTERNS[movementPattern] : "בלי דפוס תנועה";

const levelText = ({ level }: WorkoutExercise) => (level ? EXERCISE_LEVELS[level] : "-");

function Tick({ exercise, ticked, onTick }: { exercise: WorkoutExercise; ticked: boolean; onTick: () => void }) {
  return <Checkbox checked={ticked} onCheckedChange={onTick} aria-label={`בחירת ${exerciseName(exercise)}`} />;
}

/** What it needs, and under it the studio's own machine whose code finds it. */
function Equipment({ exercise }: { exercise: WorkoutExercise }) {
  return (
    <>
      {equipmentKindsText(exercise.equipmentKinds) || "-"}
      {exercise.equipmentName && (
        <span className="flex items-center gap-1 text-[13px] text-muted-foreground">
          <QrCode className="size-3.5 shrink-0" aria-label="מכשיר בסטודיו:" />
          {exercise.equipmentName}
        </span>
      )}
    </>
  );
}

function Guidance({ exercise }: { exercise: WorkoutExercise }) {
  const missing = !exercise.videoUrl && !exercise.cuesHe;
  return <span className={cn(missing && "text-muted-foreground")}>{guidanceText(exercise)}</span>;
}
