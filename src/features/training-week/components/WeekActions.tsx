"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CopyPlus, Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { copyWeekAction } from "../lib/actions/copy-week";
import { weekReadyAction } from "../lib/actions/week-ready";

/**
 * The coach's two week acts above the session builder (online track, stage
 * 3): copy last week into the empty days of this one, and tell the trainee
 * the week is ready.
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
  const [sending, startSend] = useTransition();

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

  const send = () =>
    startSend(async () => {
      const result = await weekReadyAction(traineeId, day);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      if (result.sent) {
        toast.success("ההודעה נשלחה למתאמן");
        return;
      }
      // Until the template is approved the coach sends it from their own
      // WhatsApp. A button in the toast, since a window opened after an
      // await is blocked as a popup.
      toast("ההודעה מוכנה לשליחה", {
        duration: 20000,
        action: {
          label: "שליחה בוואטסאפ",
          onClick: () => window.open(result.shareUrl, "_blank", "noopener,noreferrer"),
        },
      });
    });

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" onClick={copy} disabled={copying}>
        {copying ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <CopyPlus className="me-2 h-4 w-4" />}
        העתקה מהשבוע הקודם
      </Button>
      <Button variant="outline" size="sm" onClick={send} disabled={sending}>
        {sending ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Send className="me-2 h-4 w-4" />}
        השבוע מוכן
      </Button>
    </div>
  );
}
