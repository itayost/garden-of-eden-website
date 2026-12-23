"use client";

import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { approveAllAction } from "../../lib/actions/approve";
import { ConfirmActionDialog } from "./ConfirmActionDialog";

interface ApproveAllButtonProps {
  weekStart: string;
  /** The branch in view; the action approves only its rows. */
  branchId?: string;
  /** Pending reports in view that have a text. */
  count: number;
  /** approvalSendLabel() for now: whether the approved reports go out at once. */
  sendTiming: string;
  className?: string;
}

/** "3 דוחות אושרו ונשלחו", or what went out of how many when the send did not finish. */
function approvedMessage(count: number, sent: number): string {
  const approved = count === 1 ? "דוח אחד אושר" : `${count} דוחות אושרו`;
  if (sent === 0) return approved;
  if (sent === count) return count === 1 ? "דוח אחד אושר ונשלח" : `${count} דוחות אושרו ונשלחו`;
  return `${approved}, ${sent} נשלחו. השאר יישלחו בחלון השליחה הבא`;
}

/**
 * "אישור כל הממתינים": approves the pending reports in view. Held reports
 * are never included; a Hold always needs a person to open the report.
 */
export function ApproveAllButton({ weekStart, branchId, count, sendTiming, className }: ApproveAllButtonProps) {
  const router = useRouter();

  async function approveAll(): Promise<boolean> {
    const result = await approveAllAction({ weekStart, filterBranchId: branchId });
    if ("error" in result) {
      toast.error(result.error);
      return false;
    }
    toast.success(approvedMessage(result.count, result.sent));
    if (result.held > 0) {
      toast.warning(
        result.held === 1
          ? "דוח אחד עוכב: נוספו עליו נתונים שמחייבים בדיקה"
          : `${result.held} דוחות עוכבו: נוספו עליהם נתונים שמחייבים בדיקה`,
      );
    }
    router.refresh();
    return true;
  }

  return (
    <ConfirmActionDialog
      title="לאשר את כל הממתינים?"
      description={`${count === 1 ? "דוח אחד ממתין" : `${count} דוחות ממתינים`} לאישור בתצוגה הזו. דוחות מעוכבים לא יאושרו. ${sendTiming}.`}
      confirmLabel="אישור הכל"
      busyLabel="מאשר..."
      onConfirm={approveAll}
      trigger={
        <Button type="button" variant="outline" size="tap" disabled={count === 0} className={cn("font-bold shadow-none", className)}>
          <CheckCheck aria-hidden="true" />
          {count === 1 ? "אישור הדוח הממתין" : `אישור כל ${count} הממתינים`}
        </Button>
      }
    />
  );
}
