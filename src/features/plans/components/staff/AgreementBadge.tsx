"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { resendAgreementLinkAction } from "../../lib/actions/staff-payment";

/** "הסכם נחתם" or, as an exception, "הסכם לא נחתם" with a resend. */
export function AgreementBadge({
  agreementId,
  signed,
  short = false,
}: {
  agreementId: string | null;
  signed: boolean;
  /** Beside a label that already says "הסכם". */
  short?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  // The template waits for Meta: the staff member sends it from their own WhatsApp.
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  if (!agreementId) return null;
  if (signed) return <StateChip>{short ? "נחתם" : "הסכם נחתם"}</StateChip>;

  const resend = () =>
    startTransition(async () => {
      const result = await resendAgreementLinkAction(agreementId);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      if ("shareUrl" in result) {
        setShareUrl(result.shareUrl);
        return;
      }
      toast.success("הקישור לחתימה נשליחה חוזרת");
    });

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <StateChip tone="attention">{short ? "לא נחתם" : "הסכם לא נחתם"}</StateChip>
      {shareUrl ? (
        <Button size="sm" variant="ghost" className="h-11 px-2 lg:h-8" asChild>
          <a href={shareUrl} target="_blank" rel="noreferrer">
            <Send className="me-1 size-3.5" />
            פתיחת וואטסאפ להורה
          </a>
        </Button>
      ) : (
        <Button size="sm" variant="ghost" className="h-11 px-2 lg:h-8" onClick={resend} disabled={pending}>
          {pending ? <Loader2 className="me-1 size-3.5 animate-spin" /> : <Send className="me-1 size-3.5" />}
          שליחה חוזרת
        </Button>
      )}
    </span>
  );
}
