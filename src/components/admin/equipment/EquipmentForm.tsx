"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { PanelButtons } from "@/components/admin/lists/PanelButtons";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useServerAct } from "@/hooks/useServerAct";
import { createEquipmentAction, updateEquipmentAction } from "@/lib/actions/equipment";
import { numText } from "@/lib/utils/performance-profile";
import { equipmentFormSchema, type EquipmentFormInput } from "@/lib/validations/exercise-log";
import type { Equipment, EquipmentWithUsage } from "@/types/equipment";
import { EquipmentTrackingFields, Hint } from "./EquipmentTrackingFields";

function toFormValues(equipment: Equipment | null): EquipmentFormInput {
  return {
    isActive: equipment?.is_active ?? true,
    name: equipment?.name_he ?? "",
    notes: equipment?.notes_he ?? "",
    howto: equipment?.howto_he ?? "",
    // A brand-new machine measures weight and reps, which is what every
    // machine effectively did before profiles existed.
    tracksWeight: equipment?.tracks_weight ?? true,
    tracksReps: equipment?.tracks_reps ?? true,
    tracksDuration: equipment?.tracks_duration ?? false,
    tracksDistance: equipment?.tracks_distance ?? false,
    defaultSets: numText(equipment?.default_sets),
    defaultReps: numText(equipment?.default_reps),
    defaultWeightKg: numText(equipment?.default_weight_kg),
    defaultDurationSeconds: numText(equipment?.default_duration_seconds),
    defaultDistanceM: numText(equipment?.default_distance_m),
    weightMinKg: numText(equipment?.weight_min_kg),
    weightMaxKg: numText(equipment?.weight_max_kg),
    weightStepKg: numText(equipment?.weight_step_kg),
  };
}

interface EquipmentFormProps {
  /** Null for a new machine. */
  equipment: EquipmentWithUsage | null;
  onDirty: (dirty: boolean) => void;
  onClose: () => void;
}

/** A machine's details beside the list. Its code never changes: the stickers are printed. */
export function EquipmentForm({ equipment, onDirty, onClose }: EquipmentFormProps) {
  const { busy, run } = useServerAct();
  const form = useForm<EquipmentFormInput>({
    resolver: zodResolver(equipmentFormSchema),
    defaultValues: toFormValues(equipment),
  });
  const {
    register,
    control,
    setValue,
    formState: { errors, isDirty },
  } = form;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);

  // useWatch, not watch(): the React Compiler can memoize a subscription.
  const name = useWatch({ control, name: "name" });
  const isActive = useWatch({ control, name: "isActive" });
  // A cross-field failure can land on an input hidden behind its measure, so
  // the first one that is not the name's is said under the whole block.
  const measureError = Object.entries(errors).find(([field]) => field !== "name")?.[1]?.message;

  const save = form.handleSubmit((values) =>
    run(
      async () => (equipment ? updateEquipmentAction({ ...values, equipmentId: equipment.id }) : createEquipmentAction(values)),
      () => {
        toast.success(equipment ? "הציוד עודכן" : "הציוד נוצר, אפשר להדפיס מדבקה");
        onClose();
      },
    ),
  );

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <div className="space-y-1">
        <PanelHead title={equipment?.name_he ?? "ציוד חדש"} back="חזרה לציוד" onClose={onClose} disabled={busy} />
        <p className="text-[13px] leading-snug text-muted-foreground">
          {equipment ? (
            <>
              קוד <bdi>{equipment.code}</bdi>. המדבקות שהודפסו נשארות תקפות.
            </>
          ) : (
            "הקוד למדבקה נוצר עם השמירה. סריקה שלה פותחת למתאמן את רישום התרגיל."
          )}
        </p>
        {equipment?.exerciseCount === 0 && (
          <NeedsLook className="items-start leading-snug [&>svg]:mt-0.5">אין תרגילים על הציוד הזה, ולכן סריקה לא תתאים לאף תרגיל באימון.</NeedsLook>
        )}
      </div>
      <form onSubmit={save} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="equipment-name">שם</Label>
          <Input
            id="equipment-name"
            placeholder="למשל: מתקן סקוואט"
            disabled={busy}
            aria-invalid={Boolean(errors.name)}
            className="h-11 rounded-xl"
            {...register("name")}
          />
          {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
        </div>

        <EquipmentTrackingFields form={form} disabled={busy} />
        {measureError && (
          <p role="alert" className="text-sm text-destructive">
            {measureError}
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="equipment-howto">איך מבצעים</Label>
          <Textarea
            id="equipment-howto"
            rows={3}
            placeholder="גובה מושב, מיקום פין, כפות רגליים ברוחב כתפיים"
            disabled={busy}
            className="rounded-xl"
            {...register("howto")}
          />
          <Hint>הגדרות המכשיר עצמו. הוראות הביצוע של התרגיל נשארות על התרגיל.</Hint>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="equipment-notes">הערות (לא חובה)</Label>
          <Textarea id="equipment-notes" rows={2} disabled={busy} className="rounded-xl" {...register("notes")} />
        </div>

        {equipment && (
          <div className="flex items-center justify-between gap-4 border-t border-forest/10 pt-4">
            <div className="space-y-1">
              <Label htmlFor="equipment-active">פעיל</Label>
              <p className="text-[13px] leading-snug text-muted-foreground">ציוד לא פעיל לא נסרק ולא מופיע בבחירת תרגילים.</p>
            </div>
            <Switch
              id="equipment-active"
              checked={isActive}
              onCheckedChange={(next) => setValue("isActive", next, { shouldDirty: true })}
              disabled={busy}
            />
          </div>
        )}

        <PanelButtons label={equipment ? "שמירה" : "הוספת הציוד"} busy={busy} disabled={!name?.trim()} onCancel={onClose} />
      </form>
    </Card>
  );
}
