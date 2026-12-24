"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { callbackOf, canHaveCallback } from "@/lib/leads/callback";
import { updateLeadAction } from "@/lib/actions/admin-leads";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { leadUpdateSchema, parseBirthYearInput, type LeadUpdateInput } from "@/lib/validations/leads";
import type { LeadTab } from "@/types/lead-tabs";
import { LEAD_SOURCE_LABELS, LEAD_SOURCES, type Lead, type LeadSource } from "@/types/leads";
import { TrainerAssignmentSelect } from "../TrainerAssignmentSelect";
import { CallbackPicker, callbackOwnerNote } from "./CallbackPicker";

const FIELD_CLASS = "h-11 w-full rounded-xl data-[size=default]:h-11";

/** The form's start: the status and the deal go back as they are, since they change elsewhere. */
const valuesOf = (lead: Lead): LeadUpdateInput => ({
  id: lead.id,
  name: lead.name,
  phone: formatPhoneToLocal(lead.phone),
  status: lead.status,
  source: lead.source,
  tab_id: lead.tab_id,
  is_from_haifa: lead.is_from_haifa,
  note: lead.note || "",
  payment: lead.payment,
  months: lead.months,
  total_payment: lead.total_payment,
  club: lead.club || "",
  birth_year: lead.birth_year,
  additional_info: lead.additional_info || "",
  assigned_trainer_id: lead.assigned_trainer_id,
});

interface LeadEditFormProps {
  lead: Lead;
  trainers: TrainerOption[];
  tabs: LeadTab[];
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

/** Everything staff may correct on a lead, in the record's place until saved or left. */
export function LeadEditForm({ lead, trainers, tabs, onSaved, onCancel }: LeadEditFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LeadUpdateInput>({ resolver: zodResolver(leadUpdateSchema), defaultValues: valuesOf(lead) });

  // Left out of what is sent until it is touched, so an edit of something else keeps it as it is.
  const editedCallback = watch("callback");
  const callback = editedCallback === undefined ? callbackOf(lead) : editedCallback;

  const save = async (values: LeadUpdateInput) => {
    try {
      const result = await updateLeadAction(values);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("הליד עודכן");
      await onSaved();
    } catch {
      toast.error("שגיאה בעדכון ליד");
    }
  };

  return (
    <form onSubmit={handleSubmit(save)} className="space-y-4" noValidate>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <Field id="lead-name" label="שם" error={errors.name?.message}>
          <Input id="lead-name" className={FIELD_CLASS} {...errorProps("lead-name", errors.name)} {...register("name")} />
        </Field>
        <Field id="lead-phone" label="טלפון" error={errors.phone?.message}>
          <Input
            id="lead-phone"
            type="tel"
            inputMode="tel"
            dir="ltr"
            placeholder="0501234567"
            className={FIELD_CLASS}
            {...errorProps("lead-phone", errors.phone)}
            {...register("phone")}
          />
        </Field>
        <Field id="lead-club" label="מועדון">
          <Input id="lead-club" placeholder="שם המועדון" className={FIELD_CLASS} {...register("club")} />
        </Field>
        <Field id="lead-birth-year" label="שנתון" error={errors.birth_year?.message}>
          <Input
            id="lead-birth-year"
            type="number"
            inputMode="numeric"
            min={1990}
            max={2030}
            placeholder="למשל 2014"
            className={FIELD_CLASS}
            {...errorProps("lead-birth-year", errors.birth_year)}
            {...register("birth_year", { setValueAs: parseBirthYearInput })}
          />
        </Field>
        <Field id="lead-tab" label="טאב">
          <Select dir="rtl" value={watch("tab_id")} onValueChange={(tab) => setValue("tab_id", tab)}>
            <SelectTrigger id="lead-tab" className={FIELD_CLASS}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tabs.map((tab) => (
                <SelectItem key={tab.id} value={tab.id}>
                  {tab.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id="lead-source" label="מקור">
          <Select dir="rtl" value={watch("source")} onValueChange={(source) => setValue("source", source as LeadSource)}>
            <SelectTrigger id="lead-source" className={FIELD_CLASS}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEAD_SOURCES.map((source) => (
                <SelectItem key={source} value={source}>
                  {LEAD_SOURCE_LABELS[source]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field id="lead-assigned-trainer" label="מאמן משוייך">
        <TrainerAssignmentSelect
          id="lead-assigned-trainer"
          triggerClassName={FIELD_CLASS}
          trainers={trainers}
          value={watch("assigned_trainer_id") ?? null}
          onChange={(id) => setValue("assigned_trainer_id", id)}
        />
      </Field>
      <Label className="min-h-11 cursor-pointer gap-2.5">
        <Checkbox
          checked={watch("is_from_haifa") ?? false}
          onCheckedChange={(checked) => setValue("is_from_haifa", checked === true)}
          className="size-[18px]"
        />
        מחיפה
      </Label>
      <Field id="lead-additional-info" label="מידע נוסף" error={errors.additional_info?.message}>
        <Textarea
          id="lead-additional-info"
          rows={3}
          placeholder="פרטי רקע, היסטוריה, וכו'"
          className="rounded-xl"
          {...register("additional_info")}
        />
      </Field>
      {canHaveCallback(lead.status) && (
        <div className="space-y-3 rounded-xl border border-forest/10 p-3.5">
          <CallbackPicker
            title="תזכורת לחזור לליד"
            value={callback}
            onChange={(next) => setValue("callback", next)}
            withNote
            clearable
          />
          {callback && (
            <p className="text-[13px] text-muted-foreground">
              {callbackOwnerNote(watch("assigned_trainer_id") ?? null, trainers)}
            </p>
          )}
        </div>
      )}
      <Field id="lead-note" label="הערות" error={errors.note?.message}>
        <Textarea id="lead-note" rows={3} className="rounded-xl" {...register("note")} />
      </Field>

      <div className="flex gap-2">
        <Button type="submit" size="tap" className="flex-1 font-bold" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
          שמירת השינויים
        </Button>
        <Button type="button" variant="outline" size="tap" disabled={isSubmitting} onClick={onCancel}>
          ביטול
        </Button>
      </div>
    </form>
  );
}

const errorProps = (id: string, error: unknown) =>
  error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
