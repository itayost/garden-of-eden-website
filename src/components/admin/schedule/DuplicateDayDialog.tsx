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
import { Input } from "@/components/ui/input";
import { addDays } from "@/lib/utils/iso-date";
import { Label } from "@/components/ui/label";
import { duplicateDayAction } from "@/lib/actions/daily-schedule";

interface DuplicateDayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The day currently viewed — the duplication TARGET. */
  targetDate: string;
}

/** Copies another day's board, rosters included, onto an empty day. Key it by the target: the source starts a day before. */
export function DuplicateDayDialog({ open, onOpenChange, targetDate }: DuplicateDayDialogProps) {
  const { branchId } = useCurrentBranch();
  const router = useRouter();
  const [fromDate, setFromDate] = useState(addDays(targetDate, -1));
  const [loading, setLoading] = useState(false);

  const handleDuplicate = async () => {
    setLoading(true);
    try {
      const result = await duplicateDayAction({ fromDate, toDate: targetDate, branchId });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(`שוכפלו ${result.count} סלוטים`);
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("שגיאה בשכפול היום");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>שכפול לוח</AlertDialogTitle>
          <AlertDialogDescription>
            כל הסלוטים של יום המקור יועתקו ליום הנוכחי, כולל רשימות המתאמנים.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2">
          <Label htmlFor="duplicate-from">יום המקור</Label>
          <Input
            id="duplicate-from"
            type="date"
            value={fromDate}
            max={targetDate}
            onChange={(event) => setFromDate(event.target.value)}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>ביטול</AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              handleDuplicate();
            }}
            disabled={loading || !fromDate}
          >
            {loading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            שכפול
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
