"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markHandledAction } from "../lib/actions/handled";

export function HandledButton({
  conversationId,
  shownLastMessageId,
}: {
  conversationId: string;
  shownLastMessageId: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const markHandled = () =>
    startTransition(async () => {
      const result = await markHandledAction(conversationId, shownLastMessageId);
      // On success the action's revalidation re-renders the page.
      if ("error" in result) toast.error(result.error);
    });
  return (
    <Button size="tap" className="px-4 font-bold" onClick={markHandled} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
      טופל
    </Button>
  );
}
