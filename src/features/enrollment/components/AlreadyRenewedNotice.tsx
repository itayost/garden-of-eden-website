import { CalendarCheck } from "lucide-react";
import { ddmmyyyy } from "@/lib/plans/confirmation-copy";
import { NoticeCard } from "./ui/NoticeCard";

interface AlreadyRenewedNoticeProps {
  /** ISO date: the last day already paid for. */
  until: string;
  onBuyAnyway: () => void;
}

/** Shown on a renewal link when the next Plan is already paid and waiting. Never blocks. */
export function AlreadyRenewedNotice({ until, onBuyAnyway }: AlreadyRenewedNoticeProps) {
  return (
    <NoticeCard
      icon={CalendarCheck}
      tone="done"
      title={`המסלול כבר חודש עד ${ddmmyyyy(until)}`}
      action={
        <button
          type="button"
          onClick={onBuyAnyway}
          className="min-h-11 self-start text-sm font-semibold underline underline-offset-[3px]"
        >
          לרכישת מסלול נוסף בכל זאת
        </button>
      }
    >
      המסלול הבא כבר שולם ומחכה בתור. אין צורך לשלם שוב.
    </NoticeCard>
  );
}
