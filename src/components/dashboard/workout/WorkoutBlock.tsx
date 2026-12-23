"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, CirclePlay, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BLOCK_TYPES, blockHow, type BlockGroup } from "@/lib/workouts/blocks";
import { targetChips } from "@/lib/workouts/target-chips";
import type { SessionExercise } from "@/types/training-session";
import { exerciseName, loggedLine } from "./exercise-view";

const LINK = "inline-flex min-h-8 items-center gap-1 text-[13px] underline underline-offset-2";

/** One block of the player's workout: how it is done, then its exercises. A plain workout is one block with no heading. */
export function WorkoutBlock({
  group,
  canLog,
  pendingId,
  onDone,
  onEdit,
}: {
  group: BlockGroup<SessionExercise>;
  canLog: boolean;
  /** The exercise being logged right now. */
  pendingId: string | null;
  /** "בוצע" on an exercise with no log yet. */
  onDone: (exercise: SessionExercise) => void;
  /** "עדכון" on one that has. */
  onEdit: (exercise: SessionExercise) => void;
}) {
  const { block, letter, rows } = group;
  const how = blockHow(group);
  const name = block.name || (block.type === "regular" ? "" : BLOCK_TYPES[block.type].label);

  return (
    <section aria-label={letter ? `בלוק ${letter}` : "התרגילים"} className="overflow-hidden rounded-2xl border border-forest/10 bg-card text-forest">
      {letter && (
        <header className="border-b border-forest/10 px-3.5 py-3">
          <h2 className="font-extrabold">
            {letter}
            {name && ` · ${name}`}
          </h2>
          {how && <p className="text-[13.5px] text-muted-foreground">{how}</p>}
        </header>
      )}
      <ul className="divide-y divide-forest/10">
        {rows.map(({ code, row }, index) => (
          <ExerciseItem
            key={row.id}
            code={code}
            exercise={row}
            chips={targetChips(group, index)}
            canLog={canLog}
            pending={pendingId === row.id}
            onDone={() => onDone(row)}
            onEdit={() => onEdit(row)}
          />
        ))}
      </ul>
    </section>
  );
}

function ExerciseItem({
  code,
  exercise,
  chips,
  canLog,
  pending,
  onDone,
  onEdit,
}: {
  code: string;
  exercise: SessionExercise;
  chips: string[];
  canLog: boolean;
  pending: boolean;
  onDone: () => void;
  onEdit: () => void;
}) {
  const [cuesOpen, setCuesOpen] = useState(false);
  const logged = loggedLine(exercise);
  const name = exerciseName(exercise);
  const cues = exercise.exercise?.cues_he;
  const video = exercise.exercise?.video_url;

  return (
    <li className={cn("flex items-start gap-3 px-3.5 py-3 transition-colors", logged && "bg-done")}>
      {logged ? (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 16 }}
          className="grid size-8 shrink-0 place-items-center rounded-full bg-done-ink text-white"
        >
          <Check className="size-4" strokeWidth={3} aria-hidden="true" />
        </motion.span>
      ) : (
        <span dir="ltr" className="grid size-8 shrink-0 place-items-center rounded-full bg-chip text-[13px] font-extrabold">
          {code}
        </span>
      )}

      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-bold leading-tight">{name}</p>
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="היעד">
            {chips.map((chip) => (
              <li key={chip} className="rounded-full bg-chip px-2.5 py-0.5 text-[12.5px] tabular-nums">
                {chip}
              </li>
            ))}
          </ul>
        )}
        {exercise.notes_he && <p className="text-[13px] text-muted-foreground">{exercise.notes_he}</p>}
        {logged && <p className="text-[13.5px] font-bold text-done-ink tabular-nums">{logged}</p>}
        {(video || cues) && (
          <div className="flex flex-wrap gap-x-4">
            {video && (
              <a href={video} target="_blank" rel="noopener noreferrer" className={LINK}>
                <CirclePlay className="size-4" aria-hidden="true" />
                סרטון
              </a>
            )}
            {cues && (
              <button type="button" onClick={() => setCuesOpen(!cuesOpen)} aria-expanded={cuesOpen} className={LINK}>
                איך מבצעים
              </button>
            )}
          </div>
        )}
        {cues && cuesOpen && <p className="text-[13px] text-muted-foreground">{cues}</p>}
      </div>

      {canLog && (
        <Button
          size="tap"
          variant={logged ? "soft" : "brand"}
          className="self-center"
          aria-label={`${logged ? "עדכון" : "בוצע"}: ${name}`}
          disabled={pending}
          onClick={logged ? onEdit : onDone}
        >
          {pending && <Loader2 className="animate-spin" />}
          {logged ? "עדכון" : "בוצע"}
        </Button>
      )}
    </li>
  );
}
