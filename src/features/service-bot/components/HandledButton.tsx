"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markHandledAction } from "../lib/actions/handled";

export function HandledButton({
  conversationId,
  shownWaitingSince,
}: {
  conversationId: string;
  shownWaitingSince: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const markHandled = () =>
    startTransition(async () => {
      const result = await markHandledAction(conversationId, shownWaitingSince);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    });
  return (
    <Button size="sm" variant="outline" onClick={markHandled} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
      טופל
    </Button>
  );
}
