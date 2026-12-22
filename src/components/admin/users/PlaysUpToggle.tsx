"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PlaysUpMark } from "@/components/admin/schedule/PlaysUpMark";
import { Switch } from "@/components/ui/switch";
import { setPlaysUp } from "@/lib/actions/admin-plays-up";

interface PlaysUpToggleProps {
  userId: string;
  playsUp: boolean;
}

/**
 * The A mark: staff cleared this trainee to train with
 * an older birth year, and the calendar shows an "A" by his name. Saves at
 * once.
 */
export function PlaysUpToggle({ userId, playsUp }: PlaysUpToggleProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const toggle = (next: boolean) => {
    startTransition(async () => {
      const result = await setPlaysUp(userId, next);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(next ? "סומן A: יכול לעלות שנתון" : "סימון A הוסר");
      router.refresh();
    });
  };

  return (
    <div className="flex min-h-11 items-center justify-between gap-3" aria-busy={pending}>
      <label htmlFor={`plays-up-${userId}`} className="min-w-0">
        <span className="block text-[14.5px] font-semibold">יכול לעלות שנתון</span>
        <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
          מסומן <PlaysUpMark /> ליד השם ביומן
        </span>
      </label>
      <Switch id={`plays-up-${userId}`} checked={playsUp} onCheckedChange={toggle} disabled={pending} />
    </div>
  );
}
