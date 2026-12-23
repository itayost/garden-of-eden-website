"use client";

import Link from "next/link";
import { ChevronUp, FileText, Trash2 } from "lucide-react";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { AreaField, TextField } from "@/components/admin/lists/TextFields";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { DrillRow } from "@/features/development-book/lib/parameter-form";
import type { BookMuscle } from "@/features/development-book/lib/types";
import { MuscleMultiSelect } from "../MuscleMultiSelect";

interface DrillEditorProps {
  drill: DrillRow;
  muscles: BookMuscle[];
  first: boolean;
  last: boolean;
  disabled: boolean;
  onChange: (changes: Partial<DrillRow>) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
  onClose: () => void;
  /** Asks before leaving unsaved changes; false keeps the page. */
  mayLeave: () => boolean;
}

/** One drill, open in the list with room for its texts. */
export function DrillEditor({ drill, muscles, first, last, disabled, onChange, onMove, onRemove, onClose, mayLeave }: DrillEditorProps) {
  const id = (field: string) => `drill-${drill.key}-${field}`;
  const name = drill.name_he || drill.name_en || "תרגיל חדש";
  return (
    <div className="space-y-4 bg-chip/60 p-4 [&_input]:bg-white [&_textarea]:bg-white">
      <div className="flex items-center justify-between gap-2">
        <h3 className="min-w-0 break-words font-bold">{name}</h3>
        <span className="flex shrink-0 items-center">
          <MoveButtons name={name} first={first} last={last} busy={disabled} onMove={onMove} />
          <Button type="button" variant="ghost" className="max-lg:h-11" onClick={onClose}>
            <ChevronUp aria-hidden="true" />
            סגירה
          </Button>
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[2fr_2fr_1fr]">
        <TextField id={id("he")} label="שם בעברית" value={drill.name_he} onChange={(name_he) => onChange({ name_he })} disabled={disabled} />
        <TextField id={id("en")} label="שם באנגלית" ltr value={drill.name_en} onChange={(name_en) => onChange({ name_en })} disabled={disabled} />
        <TextField id={id("sets")} label="סטים" value={drill.sets_he} onChange={(sets_he) => onChange({ sets_he })} disabled={disabled} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <AreaField id={id("how")} label="איך מבצעים" rows={3} value={drill.how_he} onChange={(how_he) => onChange({ how_he })} disabled={disabled} />
        <AreaField id={id("why")} label="למה" rows={3} value={drill.why_he} onChange={(why_he) => onChange({ why_he })} disabled={disabled} />
        <AreaField id={id("connect")} label="חיבור למשחק" value={drill.connect_he} onChange={(connect_he) => onChange({ connect_he })} disabled={disabled} />
        <div className="space-y-1.5">
          <Label>שרירים</Label>
          <MuscleMultiSelect muscles={muscles} selected={drill.muscle_ids} onChange={(muscle_ids) => onChange({ muscle_ids })} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {drill.id ? (
          <Button asChild variant="outline" size="tap">
            <Link
              href={`/admin/book/drills/${drill.id}`}
              onClick={(event) => {
                if (!mayLeave()) event.preventDefault();
              }}
            >
              <FileText aria-hidden="true" />
              {drill.hasCard ? "כרטיס מורחב: שגיאות, שלבים ומדדים" : "הוספת כרטיס מורחב"}
            </Link>
          </Button>
        ) : (
          <p className="text-[13px] text-muted-foreground">כרטיס מורחב אפשר להוסיף אחרי השמירה</p>
        )}
        <Button type="button" variant="ghost" size="tap" className="text-destructive hover:text-destructive" onClick={onRemove} disabled={disabled}>
          <Trash2 aria-hidden="true" />
          מחיקת התרגיל
        </Button>
      </div>
    </div>
  );
}
