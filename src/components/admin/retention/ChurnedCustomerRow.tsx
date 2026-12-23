"use client";

import { memo, useState } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { TrainerAssignmentSelect } from "@/components/admin/leads/TrainerAssignmentSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DayNumber } from "@/features/player-page/components/PlayerCard";
import type { ChurnedCustomer } from "@/lib/actions/admin-churned-customers";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils/date";
import { shortDateYear } from "@/lib/utils/iso-date";
import { NOTE_COLOR_BG, type NoteColor } from "@/lib/validations/churned-customers";
import { ChurnedColorPicker } from "./ChurnedColorPicker";

type DeleteResult = { error: string } | { success: true };
type Patch = { name?: string; endDate?: string; note?: string; noteColor?: NoteColor };

interface ChurnedCustomerRowProps {
  readonly row: ChurnedCustomer;
  readonly trainers: TrainerOption[];
  readonly onUpdate: (id: string, patch: Patch) => Promise<{ error: string | null }>;
  readonly onAssignTrainer: (id: string, trainerId: string | null) => Promise<void>;
  readonly onDelete: (id: string) => Promise<DeleteResult>;
}

/** The columns of the list from `xl`; its head uses the same. */
export const CHURNED_GRID = "xl:grid xl:grid-cols-[1.3fr_100px_2.2fr_150px_110px_84px] xl:items-center xl:gap-3";

const ICON_BUTTON = "size-11 rounded-xl p-0 xl:size-10";

function ChurnedCustomerRowInner({ row, trainers, onUpdate, onAssignTrainer, onDelete }: ChurnedCustomerRowProps) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="px-4 py-3">
        <ChurnedEditForm row={row} onUpdate={onUpdate} onClose={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className={cn("space-y-2 px-4 py-3 xl:space-y-0", CHURNED_GRID)}>
      <div className="flex items-baseline justify-between gap-3 xl:contents">
        <span className="min-w-0 break-words text-[15px] font-bold">{row.name}</span>
        <DayNumber>{shortDateYear(row.end_date)}</DayNumber>
      </div>
      {row.note || row.note_color !== "none" ? (
        <p
          className={cn(
            "min-h-6 whitespace-pre-wrap break-words rounded-xl px-2.5 py-1.5 text-sm",
            NOTE_COLOR_BG[row.note_color] || "bg-background",
          )}
        >
          {row.note}
        </p>
      ) : (
        <span className="hidden text-muted-foreground xl:block">-</span>
      )}
      <div className="flex items-center gap-1.5 xl:contents">
        <TrainerAssignmentSelect
          trainers={trainers}
          value={row.assigned_trainer_id}
          onChange={(trainerId) => onAssignTrainer(row.id, trainerId)}
          triggerClassName="w-36 rounded-xl data-[size=default]:h-11 xl:w-full xl:data-[size=default]:h-10"
          label={`מאמן משוייך ל${row.name}`}
        />
        <span className="min-w-0 flex-1 text-[13px] text-muted-foreground">
          <span className="xl:hidden">עודכן </span>
          {formatRelativeTime(row.updated_at)}
        </span>
        <span className="flex">
          <Button variant="ghost" className={ICON_BUTTON} onClick={() => setEditing(true)} aria-label={`עריכת ${row.name}`}>
            <Pencil aria-hidden="true" />
          </Button>
          <DeleteConfirmDialog
            title="מחיקת רשומה"
            description={`למחוק את ${row.name}?`}
            successMessage="הרשומה נמחקה"
            errorMessage="שגיאה במחיקה"
            onDelete={() => onDelete(row.id)}
            trigger={
              <Button variant="ghost" className={cn(ICON_BUTTON, "text-destructive hover:text-destructive")} aria-label={`מחיקת ${row.name}`}>
                <Trash2 aria-hidden="true" />
              </Button>
            }
          />
        </span>
      </div>
    </li>
  );
}

export const ChurnedCustomerRow = memo(ChurnedCustomerRowInner);

function ChurnedEditForm({
  row,
  onUpdate,
  onClose,
}: {
  row: ChurnedCustomer;
  onUpdate: ChurnedCustomerRowProps["onUpdate"];
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(row.name);
  const [endDate, setEndDate] = useState(row.end_date);
  const [note, setNote] = useState(row.note);
  const [noteColor, setNoteColor] = useState<NoteColor>(row.note_color);

  const save = async () => {
    setSaving(true);
    const result = await onUpdate(row.id, { name, endDate, note, noteColor });
    setSaving(false);
    if (!result.error) onClose();
  };

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Input
        aria-label="שם לקוח"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-11 min-w-40 flex-1 rounded-xl xl:h-10"
      />
      <Input
        type="date"
        aria-label="תאריך סיום"
        value={endDate}
        onChange={(e) => setEndDate(e.target.value)}
        className="h-11 w-40 rounded-xl xl:h-10"
      />
      <Input
        aria-label="הערה"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="h-11 min-w-48 flex-[2] rounded-xl xl:h-10"
      />
      <ChurnedColorPicker value={noteColor} onChange={setNoteColor} />
      <Button type="submit" className="h-11 rounded-xl font-bold xl:h-10" disabled={saving}>
        {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
        שמור
      </Button>
      <Button type="button" variant="ghost" className="h-11 rounded-xl xl:h-10" onClick={onClose} disabled={saving}>
        ביטול
      </Button>
    </form>
  );
}
