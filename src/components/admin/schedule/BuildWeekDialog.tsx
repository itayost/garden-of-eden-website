"use client";

import { useCurrentBranch } from "@/features/branches/components/BranchContext";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buildWeekFromWeeklyScheduleAction } from "@/lib/actions/daily-schedule";

interface BuildWeekDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The Sunday of the week on screen. */
  weekStart: string;
  /** Days the action would seed, counted with the same rule it uses. */
  buildableCount: number;
  /** Slots those days would produce, for the confirmation. */
  slotCount: number;
}

/**
 * Confirms adding the week's missing hours from the template in one press. The
 * per-day build remains the only way to backfill a day already past.
 */
export function BuildWeekDialog({ open, onOpenChange, weekStart, buildableCount, slotCount }: BuildWeekDialogProps) {
  const { branchId } = useCurrentBranch();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleBuild = async () => {
    setLoading(true);
    try {
      const result = await buildWeekFromWeeklyScheduleAction({ weekStart, branchId });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(
        `נבנו ${result.count} סלוטים ב-${result.dayCount} ימים, נותר להשלים שמות`,
      );
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("שגיאה בבניית השבוע");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>בניית השבוע מהתבנית השבועית</AlertDialogTitle>
          <AlertDialogDescription>
            ייווצרו {slotCount} סלוטים ב-{buildableCount} ימים: רק שעות מהתבנית
            שעוד אינן בלוח. שעות שכבר בלוח, שעות שבוטלו לתאריך מסוים, וימים שעברו
            לא ישתנו. רשימות המתאמנים יישארו ריקות ויש להשלים אותן. רצועות ״חיזוק
            במידת הצורך״ לא ייבנו.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>ביטול</AlertDialogCancel>
          <AlertDialogAction onClick={handleBuild} disabled={loading}>
            {loading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            {loading ? "בונה..." : "בנה"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
