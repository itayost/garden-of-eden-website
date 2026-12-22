"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { extendPlanAction } from "../../lib/actions/admin-plans";

interface ExtendPlanDialogProps {
  planId: string;
  planName: string;
  /** The last day the Plan can run today, which the field starts from. */
  currentEnd: string;
  /** The Plan's stored ends_on: the change is refused if it moved since. */
  storedEnd: string;
  onClose: () => void;
}

/** A new end date for a Plan, with a reason kept in its changes. */
export function ExtendPlanDialog({ planId, planName, currentEnd, storedEnd, onClose }: ExtendPlanDialogProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [endsOn, setEndsOn] = useState(currentEnd);
  const [reason, setReason] = useState("");

  const save = () =>
    startTransition(async () => {
      const result = await extendPlanAction({ planId, endsOn, expectedEndsOn: storedEnd, reason });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(
        result.cancelledCount > 0
          ? `התוקף עודכן. ${result.cancelledCount} אימונים בוטלו והמתאמן קיבל הודעה.`
          : "התוקף עודכן",
      );
      router.refresh();
      onClose();
    });

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>שינוי תוקף: {planName}</DialogTitle>
          <DialogDescription>תאריך מוקדם יותר יכול לבטל אימונים שכבר נשמרו אחריו.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="ends-on">תוקף עד</Label>
            <Input id="ends-on" type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} disabled={pending} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="extend-reason">סיבה</Label>
            <Textarea
              id="extend-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={300}
              disabled={pending}
            />
          </div>
          <Button
            className="w-full"
            onClick={save}
            disabled={pending || !endsOn || endsOn === currentEnd || reason.trim().length < 2}
          >
            {pending && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            שמירת התוקף
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
