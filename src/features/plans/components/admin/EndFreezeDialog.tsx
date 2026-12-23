"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/utils/date";
import { israelToday } from "@/lib/utils/tasks";
import { endFreezeAction } from "../../lib/actions/freeze";

interface EndFreezeDialogProps {
  freezeId: string;
  startsOn: string;
  planName: string;
  onClose: () => void;
}

/** Ends an open-ended Freeze: the Plan and those behind it move by the frozen days. */
export function EndFreezeDialog({ freezeId, startsOn, planName, onClose }: EndFreezeDialogProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // A Freeze that has not started yet cannot end before it does.
  const [endsOn, setEndsOn] = useState(() => {
    const today = israelToday();
    return startsOn > today ? startsOn : today;
  });

  const save = () =>
    startTransition(async () => {
      const result = await endFreezeAction({ freezeId, endsOn });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(
        result.cancelledCount > 0
          ? `ההקפאה הסתיימה. ${result.cancelledCount} אימונים בוטלו והמתאמן קיבל הודעה.`
          : "ההקפאה הסתיימה והמסלול נדחה בימי ההקפאה",
      );
      router.refresh();
      onClose();
    });

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>סיום ההקפאה: {planName}</DialogTitle>
          <DialogDescription>מוקפא מ-{formatDate(startsOn)}, בלי תאריך סיום</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="thaw-on">ההקפאה מסתיימת ב-</Label>
            <Input id="thaw-on" type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} disabled={pending} />
          </div>
          <Button className="w-full" onClick={save} disabled={pending || !endsOn}>
            {pending && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            סיום ההקפאה
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
