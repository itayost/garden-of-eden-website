"use client";

import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { contactLogSchema, type ContactLogInput } from "@/lib/validations/leads";
import { addContactLogAction } from "@/lib/actions/admin-leads";
import { CALL_EVENTS, emitCallEvent } from "@/features/call-reminders/lib/events";
import {
  LEAD_CONTACT_TYPE_LABELS,
  LEAD_OUTCOME_LABELS,
  type LeadContactType,
  type LeadContactOutcome,
} from "@/types/leads";
import { CALLBACK_BOX_CLASS, CallbackPicker } from "./record/CallbackPicker";

const SELECT_CLASS = "w-full rounded-xl data-[size=default]:h-11";

interface LeadContactLogFormProps {
  leadId: string;
  onSuccess?: () => void;
  /** The Lead owner, where the page knows them: whose dashboard the reminder goes to. */
  ownerName?: string | null;
  /** Preselects the type, e.g. "call" when documenting from a call reminder. */
  defaultContactType?: LeadContactType;
}

export function LeadContactLogForm({
  leadId,
  onSuccess,
  ownerName,
  defaultContactType,
}: LeadContactLogFormProps) {
  const id = useId();
  const [loading, setLoading] = useState(false);
  const emptyValues: ContactLogInput = {
    lead_id: leadId,
    contact_type: defaultContactType as LeadContactType,
    rep: "",
    notes: "",
    outcome: undefined,
    callback: null,
  };

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ContactLogInput>({
    resolver: zodResolver(contactLogSchema),
    defaultValues: emptyValues,
  });

  const contactType = watch("contact_type");
  const outcome = watch("outcome");
  const callback = watch("callback");

  const onSubmit = async (data: ContactLogInput) => {
    setLoading(true);
    try {
      const result = await addContactLogAction(data);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("רישום יצירת קשר נוסף בהצלחה");
      reset(emptyValues);
      // A new entry may close this staff member's call reminder for the lead.
      emitCallEvent(CALL_EVENTS.documented);
      onSuccess?.();
    } catch {
      toast.error("שגיאה בהוספת רישום");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <input type="hidden" {...register("lead_id")} />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor={`${id}-type`} className="text-xs">סוג יצירת קשר *</Label>
          <Select
            dir="rtl"
            value={contactType || ""}
            onValueChange={(v) =>
              setValue("contact_type", v as LeadContactType, { shouldValidate: true })
            }
          >
            <SelectTrigger id={`${id}-type`} className={SELECT_CLASS}>
              <SelectValue placeholder="בחר סוג" />
            </SelectTrigger>
            <SelectContent>
              {(
                Object.entries(LEAD_CONTACT_TYPE_LABELS) as [
                  LeadContactType,
                  string,
                ][]
              ).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.contact_type && (
            <p className="text-xs text-destructive">{errors.contact_type.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor={`${id}-outcome`} className="text-xs">תוצאה</Label>
          <Select
            dir="rtl"
            value={outcome || ""}
            onValueChange={(v) =>
              setValue("outcome", v as LeadContactOutcome, { shouldValidate: true })
            }
          >
            <SelectTrigger id={`${id}-outcome`} className={SELECT_CLASS}>
              <SelectValue placeholder="בחר תוצאה" />
            </SelectTrigger>
            <SelectContent>
              {(
                Object.entries(LEAD_OUTCOME_LABELS) as [
                  LeadContactOutcome,
                  string,
                ][]
              ).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {outcome === "callback" && (
        <div className={CALLBACK_BOX_CLASS}>
          <CallbackPicker
            title="מתי לחזור?"
            value={callback ? { ...callback, note: null } : null}
            onChange={(next) =>
              setValue("callback", next && { on: next.on, time: next.time }, { shouldValidate: true })
            }
          />
          {errors.callback && (
            <p role="alert" className="text-sm text-destructive">
              {errors.callback.message}
            </p>
          )}
          <p className="text-[13px] text-muted-foreground">
            {ownerName ? `תופיע בדשבורד של ${ownerName}, עם ההערה מהשיחה.` : "תופיע בדשבורד של מי שאחראי על הליד, עם ההערה מהשיחה."}
          </p>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
        <div className="space-y-1">
          <Label htmlFor={`${id}-rep`} className="text-xs">נציג</Label>
          <Input id={`${id}-rep`} placeholder="שם הנציג" className="h-11 rounded-xl" {...register("rep")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-notes`} className="text-xs">הערות</Label>
          <Textarea
            id={`${id}-notes`}
            placeholder="הערות על השיחה..."
            rows={1}
            className="min-h-11 rounded-xl"
            {...register("notes")}
          />
        </div>
      </div>

      <Button type="submit" variant="outline" size="tap" disabled={loading} className="font-bold">
        {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
        הוסף רישום
      </Button>
    </form>
  );
}
