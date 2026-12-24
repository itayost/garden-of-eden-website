"use client";

import { useState } from "react";
import { AlarmClock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { closeLeadCallbackAction, setLeadCallbackAction } from "@/lib/actions/admin-leads";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import {
  callbackOf,
  callbackWhen,
  canHaveCallback,
  defaultCallbackDay,
  nearDay,
  type CallbackInput,
} from "@/lib/leads/callback";
import { shortDateIn } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { Lead } from "@/types/leads";
import { CALLBACK_BOX_CLASS, callbackOwnerName, callbackOwnerNote, CallbackPicker } from "./CallbackPicker";

interface LeadCallbackProps {
  lead: Lead;
  trainers: TrainerOption[];
  today: string;
  onChanged: () => Promise<void>;
}

/** The reminder to call this lead back: set it, move it or close it. A lead that is over has none. */
export function LeadCallback({ lead, trainers, today, onChanged }: LeadCallbackProps) {
  const [draft, setDraft] = useState<CallbackInput | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!canHaveCallback(lead.status)) return null;
  const callback = callbackOf(lead);

  const act = async (work: () => Promise<{ success: true } | { error: string }>, done: string, failed: string) => {
    setSaving(true);
    try {
      const result = await work();
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(done);
      await onChanged();
      setEditing(false);
    } catch {
      toast.error(failed);
    } finally {
      setSaving(false);
    }
  };

  const edit = () => {
    // A day that has passed cannot be promised again, so it starts on the next one.
    const on = callback && callback.on >= today ? callback.on : defaultCallbackDay(today);
    setDraft({ on, time: callback?.time ?? null, note: callback?.note ?? null });
    setEditing(true);
  };

  if (editing) {
    return (
      <div className="space-y-3 rounded-xl border border-forest/10 p-3.5">
        <CallbackPicker title="תזכורת לחזור לליד" value={draft} onChange={setDraft} withNote />
        <p className="text-[13px] text-muted-foreground">{callbackOwnerNote(lead.assigned_trainer_id, trainers)}</p>
        <div className="flex gap-2">
          <Button
            size="tap"
            className="flex-1 font-bold"
            disabled={saving || !draft}
            onClick={() =>
              draft &&
              void act(() => setLeadCallbackAction(lead.id, draft), "התזכורת נשמרה", "שגיאה בשמירת התזכורת")
            }
          >
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            שמירת התזכורת
          </Button>
          <Button variant="outline" size="tap" disabled={saving} onClick={() => setEditing(false)}>
            ביטול
          </Button>
        </div>
      </div>
    );
  }

  if (!callback) {
    return (
      <Button variant="outline" size="tap" className="w-full font-bold" onClick={edit}>
        <AlarmClock aria-hidden="true" />
        תזכורת לחזור לליד
      </Button>
    );
  }

  const shownTo = callbackOwnerName(lead.assigned_trainer_id, trainers) ?? callbackOwnerName(lead.callback_set_by, trainers);
  const setOn = lead.callback_set_at && israelDateStr(lead.callback_set_at);
  const about = [
    shownTo && `אצל ${shownTo}`,
    setOn && `נקבע ${nearDay(setOn, today) ?? `ב-${shortDateIn(setOn, today)}`}`,
  ].filter(Boolean);

  return (
    <div className={CALLBACK_BOX_CLASS}>
      <div className="flex items-start gap-2.5">
        <AlarmClock className="mt-0.5 size-5 shrink-0 text-attention-ink" aria-hidden="true" />
        <div className="min-w-0 space-y-0.5">
          <p className="text-[15.5px] font-bold leading-snug">
            {callback.on < today ? "היה צריך לחזור" : "לחזור"} {callbackWhen(callback, today)}
          </p>
          {callback.note && <p className="break-words text-[14.5px]">{callback.note}</p>}
          <p className="text-[13px] text-muted-foreground">{about.join(" · ")}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="tap" className="flex-1 font-bold" disabled={saving} onClick={edit}>
          שינוי מועד
        </Button>
        <Button
          variant="outline"
          size="tap"
          className="flex-1 font-bold"
          disabled={saving}
          onClick={() =>
            void act(() => closeLeadCallbackAction(lead.id), "התזכורת נסגרה", "שגיאה בסגירת התזכורת")
          }
        >
          {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
          סגירת התזכורת
        </Button>
      </div>
    </div>
  );
}
