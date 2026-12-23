"use client";

import type { Dispatch, SetStateAction } from "react";
import { useCallback, useState, useTransition } from "react";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { ChurnedColorPicker } from "./ChurnedColorPicker";
import { CHURNED_GRID, ChurnedCustomerRow } from "./ChurnedCustomerRow";
import { PasteChurnedDialog } from "./PasteChurnedDialog";
import {
  createChurnedCustomer,
  updateChurnedCustomer,
  deleteChurnedCustomer,
  type ChurnedCustomer,
} from "@/lib/actions/admin-churned-customers";
import type { NoteColor } from "@/lib/validations/churned-customers";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";

interface ChurnedCustomersTabProps {
  readonly rows: readonly ChurnedCustomer[];
  readonly setRows: Dispatch<SetStateAction<readonly ChurnedCustomer[]>>;
  readonly trainers: TrainerOption[];
}

export function ChurnedCustomersTab({
  rows,
  setRows,
  trainers,
}: ChurnedCustomersTabProps) {
  const [name, setName] = useState("");
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");
  const [noteColor, setNoteColor] = useState<NoteColor>("none");
  const [isPending, startTransition] = useTransition();

  const canAdd = name.trim().length > 0 && endDate.length > 0;

  const handleAdd = () => {
    if (!canAdd) return;
    startTransition(async () => {
      const result = await createChurnedCustomer({
        name,
        endDate,
        note,
        noteColor,
      });
      if (result.error || !result.data) {
        toast.error(result.error ?? "שגיאה בשמירה");
        return;
      }
      setRows((prev) => [result.data!, ...prev]);
      setName("");
      setEndDate("");
      setNote("");
      setNoteColor("none");
      toast.success("נוסף");
    });
  };

  const handleUpdate = useCallback(
    async (
      id: string,
      patch: { name?: string; endDate?: string; note?: string; noteColor?: NoteColor },
    ) => {
      const result = await updateChurnedCustomer(id, patch);
      if (result.error || !result.data) {
        toast.error(result.error ?? "שגיאה בעדכון");
        return { error: result.error ?? "שגיאה" };
      }
      setRows((prev) => prev.map((r) => (r.id === id ? result.data! : r)));
      toast.success("עודכן");
      return { error: null };
    },
    [setRows],
  );

  const handleAssignTrainer = useCallback(
    async (id: string, trainerId: string | null) => {
      const result = await updateChurnedCustomer(id, {
        assignedTrainerId: trainerId,
      });
      if (result.error || !result.data) {
        toast.error(result.error ?? "שגיאה בשיוך מאמן");
        return;
      }
      setRows((prev) => prev.map((r) => (r.id === id ? result.data! : r)));
    },
    [setRows],
  );

  const handleDelete = useCallback(
    async (id: string): Promise<{ error: string } | { success: true }> => {
      const result = await deleteChurnedCustomer(id);
      if ("error" in result) return { error: result.error };
      setRows((prev) => prev.filter((r) => r.id !== id));
      return { success: true };
    },
    [setRows],
  );

  const handlePasted = useCallback(
    (inserted: readonly ChurnedCustomer[]) => {
      setRows((prev) => [...inserted, ...prev]);
    },
    [setRows],
  );

  return (
    <div className="space-y-4">
      <form
        className={cn(LIST_CARD_CLASS, "flex flex-wrap items-center gap-2 p-3.5")}
        onSubmit={(e) => {
          e.preventDefault();
          handleAdd();
        }}
      >
        <Input
          placeholder="שם לקוח"
          aria-label="שם לקוח"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-11 min-w-40 flex-1 rounded-xl lg:h-10"
        />
        <Input
          type="date"
          aria-label="תאריך סיום"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-11 w-40 rounded-xl lg:h-10"
        />
        <Input
          placeholder="הערה (אופציונלי)"
          aria-label="הערה"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="h-11 min-w-48 flex-[2] rounded-xl lg:h-10"
        />
        <span className="ps-2">
          <ChurnedColorPicker value={noteColor} onChange={setNoteColor} />
        </span>
        <Button type="submit" className="h-11 rounded-xl font-bold lg:h-10" disabled={!canAdd || isPending}>
          {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
          הוסף
        </Button>
        <PasteChurnedDialog onInserted={handlePasted} />
      </form>

      {rows.length === 0 ? (
        <p className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS)}>אין רשומות</p>
      ) : (
        <div className={LIST_CARD_CLASS}>
          <div
            aria-hidden="true"
            className={cn("hidden border-b border-forest/10 px-4 py-3 text-[13px] font-medium text-muted-foreground", CHURNED_GRID)}
          >
            <span>לקוח</span>
            <span>מסתיים</span>
            <span>הערה</span>
            <span>מאמן משוייך</span>
            <span>עודכן</span>
          </div>
          <ul className="divide-y divide-forest/10">
            {rows.map((row) => (
              <ChurnedCustomerRow
                key={row.id}
                row={row}
                trainers={trainers}
                onUpdate={handleUpdate}
                onAssignTrainer={handleAssignTrainer}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
