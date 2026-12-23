"use client";

import { useState } from "react";
import { Loader2, ScrollText, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendWhatsAppFlowAction, sendWhatsAppTextAction } from "@/lib/actions/admin-leads";
import { hasQuestionnaire } from "@/lib/leads/lead-list";
import type { Lead } from "@/types/leads";

/** Writes to the lead from the system's number: free text, or the questionnaire while it is not filled. */
export function LeadWhatsApp({ lead, onSent }: { lead: Lead; onSent: () => Promise<void> }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState<"flow" | "text" | null>(null);

  const send = async (kind: "flow" | "text") => {
    setSending(kind);
    try {
      const result =
        kind === "flow" ? await sendWhatsAppFlowAction(lead.id) : await sendWhatsAppTextAction(lead.id, text);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(kind === "flow" ? "השאלון נשלח בוואטסאפ" : "הודעת הוואטסאפ נשלחה");
      if (kind === "text") setText("");
      await onSent();
    } catch {
      toast.error("שגיאה בשליחה");
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-forest/10 p-3">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="הודעה חופשית..."
        aria-label="הודעת וואטסאפ חופשית"
        rows={2}
        className="rounded-xl"
      />
      <div className="flex flex-wrap gap-2">
        <Button size="tap" className="font-bold" disabled={sending !== null || !text.trim()} onClick={() => void send("text")}>
          {sending === "text" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
          שליחה
        </Button>
        {!hasQuestionnaire(lead) && (
          <Button variant="outline" size="tap" disabled={sending !== null} onClick={() => void send("flow")}>
            {sending === "flow" ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <ScrollText aria-hidden="true" />
            )}
            שליחת השאלון
          </Button>
        )}
      </div>
    </div>
  );
}
