"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bulkLinkEquipment } from "@/features/workouts/lib/actions";
import type { Equipment } from "@/types/equipment";
import { machineLabel } from "./LibraryFilterBar";

/** Means "take the link off" rather than a machine. */
const UNLINK = "none";

interface LinkMachineBarProps {
  ids: readonly string[];
  machines: readonly Equipment[];
  onClear: () => void;
  /** The exercises just linked, and their machine (null when the link was taken off). */
  onLinked: (ids: readonly string[], equipmentId: string | null) => void;
}

/** Links the ticked exercises to one studio machine, so scanning its code finds them. */
export function LinkMachineBar({ ids, machines, onClear, onLinked }: LinkMachineBarProps) {
  const [machine, setMachine] = useState("");
  const [pending, startTransition] = useTransition();

  const link = () =>
    startTransition(async () => {
      const equipmentId = machine === UNLINK ? null : machine;
      const result = await bulkLinkEquipment([...ids], equipmentId);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(
        machine === UNLINK
          ? result.updated === 1 ? "הקישור למכשיר הוסר מהתרגיל" : `הקישור למכשיר הוסר מ-${result.updated} תרגילים`
          : result.updated === 1 ? "התרגיל קושר למכשיר" : `${result.updated} תרגילים קושרו למכשיר`,
      );
      onLinked(ids, equipmentId);
    });

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-forest/10 bg-card p-2.5 ps-4">
      <span className="text-sm font-bold tabular-nums" aria-live="polite">
        {ids.length === 1 ? "נבחר תרגיל אחד" : `נבחרו ${ids.length} תרגילים`}
      </span>
      <Select dir="rtl" value={machine} onValueChange={setMachine} disabled={pending}>
        <SelectTrigger aria-label="מכשיר לקישור" className="w-56 rounded-xl shadow-none data-[size=default]:h-11 lg:data-[size=default]:h-10">
          <SelectValue placeholder="קישור למכשיר בסטודיו" />
        </SelectTrigger>
        <SelectContent>
          {machines.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {machineLabel(item)}
            </SelectItem>
          ))}
          <SelectItem value={UNLINK}>הסרת הקישור</SelectItem>
        </SelectContent>
      </Select>
      <Button className="h-11 rounded-xl font-bold lg:h-10" onClick={link} disabled={pending || !machine}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        החלה
      </Button>
      <Button variant="ghost" className="h-11 rounded-xl lg:h-10" onClick={onClear} disabled={pending}>
        ביטול הבחירה
      </Button>
    </div>
  );
}
