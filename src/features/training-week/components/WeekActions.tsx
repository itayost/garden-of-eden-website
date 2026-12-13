"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CopyPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { copyWeekAction } from "../lib/actions/copy-week";

/**
 * The coach's week act above the session builder (online track, stage 3):
 * copy last week into the empty days of this one.
 */
export function WeekActions({
  traineeId,
  day,
  keepOpenDay,
}: {
  traineeId: string;
  day: string;
  /** The builder holds unsaved rows for this empty day: the copy leaves it alone. */
  keepOpenDay: boolean;
}) {
  const router = useRouter();
  const [copying, startCopy] = useTransition();

  const copy = () =>
    startCopy(async () => {
      const result = await copyWeekAction(traineeId, day, keepOpenDay);
      if ("error" in result) {
        toast.error(result.error);
        router.refresh();
        return;
      }
      toast.success(result.copied === 0 ? "אין מה להעתיק: הימים כבר בנויים או שבשבוע הקודם לא היו אימונים" : `הועתקו ${result.copied} ימים`);
      router.refresh();
    });

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" onClick={copy} disabled={copying}>
        {copying ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <CopyPlus className="me-2 h-4 w-4" />}
        העתקה מהשבוע הקודם
      </Button>
    </div>
  );
}
