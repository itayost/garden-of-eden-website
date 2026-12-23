"use client";

import { ChevronDown, Plus } from "lucide-react";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { moveOne } from "@/features/development-book/lib/book-tree";
import {
  emptyDrill,
  removeDrill,
  restoreDrill,
  type DrillRow,
} from "@/features/development-book/lib/parameter-form";
import type { BookMuscle } from "@/features/development-book/lib/types";
import { DrillEditor } from "./DrillEditor";

interface DrillsSectionProps {
  drills: DrillRow[];
  muscles: BookMuscle[];
  openKey: string | null;
  disabled: boolean;
  onOpen: (key: string | null) => void;
  onChange: (drills: DrillRow[]) => void;
  mayLeave: () => boolean;
}

/** The parameter's drills in order, a row each; the open one shows all its fields. */
export function DrillsSection({ drills, muscles, openKey, disabled, onOpen, onChange, mayLeave }: DrillsSectionProps) {
  const nameOf = (id: string) => muscles.find((muscle) => muscle.id === id)?.nameHe;
  const detail = (drill: DrillRow) =>
    [drill.sets_he, drill.muscle_ids.flatMap((id) => nameOf(id) ?? []).join(", ")].filter(Boolean).join(" · ");
  const add = () => {
    const drill = emptyDrill(crypto.randomUUID());
    onChange([...drills, drill]);
    onOpen(drill.key);
  };
  const remove = (key: string) => {
    onChange(removeDrill(drills, key));
    onOpen(null);
  };

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-lg font-bold">תרגילים</h2>
        <Button type="button" variant="outline" size="tap" className="lg:h-10" onClick={add} disabled={disabled}>
          <Plus aria-hidden="true" />
          הוספת תרגיל
        </Button>
      </div>
      {drills.length === 0 && (
        <p className="border-t border-forest/10 px-4 py-10 text-center text-sm text-muted-foreground">
          אין תרגילים. בלי תרגיל הפרמטר לא מופיע בדוח השבועי ובהצעות היעד.
        </p>
      )}
      <ul>
        {drills.map((drill, index) => {
          const name = drill.name_he || drill.name_en || "תרגיל חדש";
          const move = (step: -1 | 1) => onChange(moveOne(drills, index, step));
          const place = { first: index === 0, last: index === drills.length - 1 };
          return (
            <li key={drill.key} className="border-t border-forest/10">
              {drill.removed ? (
                <div className="flex min-h-[62px] items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block break-words text-muted-foreground line-through">{name}</span>
                    <span className="block text-[13px] font-semibold text-destructive">
                      {drill.hasCard ? "יימחק בשמירה, יחד עם הכרטיס המורחב שלו" : "יימחק בשמירה"}
                    </span>
                  </span>
                  <Button type="button" variant="outline" size="tap" className="lg:h-10" onClick={() => onChange(restoreDrill(drills, drill.key))} disabled={disabled}>
                    ביטול המחיקה
                  </Button>
                </div>
              ) : drill.key === openKey ? (
                <DrillEditor
                  drill={drill}
                  muscles={muscles}
                  {...place}
                  disabled={disabled}
                  onChange={(changes) => onChange(drills.map((row) => (row.key === drill.key ? { ...row, ...changes } : row)))}
                  onMove={move}
                  onRemove={() => remove(drill.key)}
                  onClose={() => onOpen(null)}
                  mayLeave={mayLeave}
                />
              ) : (
                <div className="flex items-center gap-1 pe-2">
                  <button
                    type="button"
                    aria-expanded={false}
                    onClick={() => onOpen(drill.key)}
                    className="flex min-h-[62px] min-w-0 flex-1 items-center gap-3 py-2.5 ps-4 text-start leading-snug outline-none hover:bg-chip/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-bold">{name}</span>
                      {detail(drill) && <span className="block break-words text-[13px] text-muted-foreground">{detail(drill)}</span>}
                    </span>
                    {drill.hasCard && (
                      <span className="max-lg:hidden">
                        <StateChip>כרטיס מורחב</StateChip>
                      </span>
                    )}
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                  <span className="hidden shrink-0 lg:flex">
                    <MoveButtons name={name} {...place} busy={disabled} onMove={move} />
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
