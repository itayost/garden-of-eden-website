"use client";

import { useState, useTransition } from "react";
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
  /** What the callback template says to this customer, word for word. */
  callbackText: string;
}

export function ReplyBox({ conversationId, inWindow, callbackReady, callbackText }: ReplyBoxProps) {
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<ActionResult>, onDone?: () => void) =>
    startTransition(async () => {
      const result = await action();
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      // The action's revalidation re-renders the page.
      onDone?.();
    });

  if (!inWindow) {
    return (
      <div className="space-y-2.5 text-sm">
        <p className="text-muted-foreground">
          {callbackReady
            ? "עברו 24 שעות מההודעה האחרונה, ולכן וואטסאפ לא מאפשר לכתוב חופשי. אפשר לשלוח את ההודעה הקבועה, וכשתגיע תשובה אפשר יהיה לכתוב."
            : "עברו 24 שעות מההודעה האחרונה, וההודעה הקבועה עוד לא אושרה ב-Meta. כשתאושר, זו ההודעה שתישלח:"}
        </p>
        <blockquote className="rounded-xl bg-chip px-3.5 py-2.5">{callbackText}</blockquote>
        {callbackReady && (
          <Button
            variant="brand"
            size="tap"
            className="w-full font-bold"
            onClick={() => run(() => sendStaffCallbackAction(conversationId))}
            disabled={pending}
          >
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            שליחת ההודעה
          </Button>
        )}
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
        className="max-h-40 min-h-16 rounded-xl"
      />
      <Button variant="brand" size="tap" className="size-11 shrink-0 px-0 has-[>svg]:px-0" onClick={submit} disabled={pending || text.trim() === ""} aria-label="שליחה">
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
      </Button>
    </div>
  );
}
