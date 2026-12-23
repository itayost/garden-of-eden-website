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
import { buildDayFromWeeklyScheduleAction } from "@/lib/actions/daily-schedule";

interface BuildDayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The day currently viewed — the build target. */
  targetDate: string;
  /** Working stretches with no slot on this day yet: what the build adds. */
  bandCount: number;
}

/** Confirms adding the day's missing hours from the standing week. */
export function BuildDayDialog({ open, onOpenChange, targetDate, bandCount }: BuildDayDialogProps) {
  const { branchId } = useCurrentBranch();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleBuild = async () => {
    setLoading(true);
    try {
      const result = await buildDayFromWeeklyScheduleAction({ date: targetDate, branchId });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(`נבנו ${result.count} סלוטים, נותר להשלים שמות`);
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("שגיאה בבניית הלוח");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>בניית היום מהתבנית השבועית</AlertDialogTitle>
          <AlertDialogDescription>
            ייווצרו {bandCount} סלוטים לפי השיבוץ השבועי: שעה, מאמן ומיקום.
            רשימות המתאמנים יישארו ריקות ויש להשלים אותן. רצועות ״חיזוק במידת
            הצורך״ לא ייבנו.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>ביטול</AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              handleBuild();
            }}
            disabled={loading}
          >
            {loading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            בנייה
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
