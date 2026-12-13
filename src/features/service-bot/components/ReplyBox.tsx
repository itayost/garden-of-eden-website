"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendStaffCallbackAction, sendStaffReplyAction } from "../lib/actions/reply";
import type { ActionResult } from "../lib/staff-conversation";

interface ReplyBoxProps {
  conversationId: string;
  /** Under 24 hours since the customer's last message: free text is allowed. */
  inWindow: boolean;
  /** The callback template is approved and named in the environment. */
  callbackReady: boolean;
}

export function ReplyBox({ conversationId, inWindow, callbackReady }: ReplyBoxProps) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<ActionResult>, onDone?: () => void) =>
    startTransition(async () => {
      const result = await action();
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      onDone?.();
      router.refresh();
    });

  if (!inWindow) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted-foreground">
          {callbackReady
            ? "עברו 24 שעות מההודעה האחרונה של הלקוח. אפשר לשלוח הודעת חזרה, וכשיענה תוכלו לכתוב חופשי."
            : "עברו 24 שעות מההודעה האחרונה של הלקוח, ותבנית הודעת החזרה עוד לא אושרה."}
        </p>
        <Button onClick={() => run(() => sendStaffCallbackAction(conversationId))} disabled={pending || !callbackReady}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          שלח הודעת חזרה
        </Button>
      </div>
    );
  }

  const submit = () => run(() => sendStaffReplyAction(conversationId, text), () => setText(""));
  return (
    <div className="flex items-end gap-2">
      <Textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit();
        }}
        rows={2}
        placeholder="כתבו תשובה"
        disabled={pending}
        aria-label="תשובה"
      />
      <Button onClick={submit} disabled={pending || text.trim() === ""} aria-label="שליחה">
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
      </Button>
    </div>
  );
}
