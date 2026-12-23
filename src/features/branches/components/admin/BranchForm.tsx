"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PanelButtons } from "@/components/admin/lists/PanelButtons";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { TextField } from "@/components/admin/lists/TextFields";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  createBranchAction,
  updateBranchAction,
  type BranchInput,
  type BranchWithCount,
} from "@/features/branches/lib/actions/admin-branches";
import { useServerAct } from "@/hooks/useServerAct";
import { formatPhoneToLocal } from "@/lib/validations/common";

interface FormValues {
  name: string;
  managerPhone: string;
  arboxName: string;
  singlePrice: string;
  isActive: boolean;
  isOnline: boolean;
}

function formValues(branch: BranchWithCount | null): FormValues {
  return {
    name: branch?.name_he ?? "",
    managerPhone: formatPhoneToLocal(branch?.manager_phone),
    arboxName: branch?.arbox_location_name ?? "",
    singlePrice: branch?.single_session_price_ils != null ? String(branch.single_session_price_ils) : "",
    isActive: branch?.is_active ?? true,
    isOnline: branch?.is_online ?? false,
  };
}

function toInput(values: FormValues): BranchInput {
  return {
    name_he: values.name.trim(),
    arbox_location_name: values.arboxName.trim() || null,
    manager_phone: values.managerPhone.trim() || null,
    is_active: values.isActive,
    is_online: values.isOnline,
    single_session_price_ils: values.singlePrice.trim() === "" ? null : Number(values.singlePrice),
  };
}

interface BranchFormProps {
  /** Null for a new branch. */
  branch: BranchWithCount | null;
  onDirty: (dirty: boolean) => void;
  onClose: () => void;
  onSaved: () => void;
}

/** A branch's details beside the list. The single session price is said here only, with what it is for. */
export function BranchForm({ branch, onDirty, onClose, onSaved }: BranchFormProps) {
  const { busy, run } = useServerAct();
  const [initial] = useState(() => formValues(branch));
  const [values, setValues] = useState(initial);
  const set = (patch: Partial<FormValues>) => setValues((current) => ({ ...current, ...patch }));

  const dirty = (Object.keys(initial) as (keyof FormValues)[]).some((key) => values[key] !== initial[key]);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const save = () =>
    run(
      async () => (branch ? updateBranchAction(branch.id, toInput(values)) : createBranchAction(toInput(values))),
      () => {
        toast.success(branch ? "הסניף עודכן" : "הסניף נוצר");
        onSaved();
      },
    );

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead title={branch?.name_he ?? "סניף חדש"} back="חזרה לסניפים" onClose={onClose} disabled={busy} />
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <TextField id="branch-name" label="שם הסניף" value={values.name} onChange={(name) => set({ name })} placeholder="למשל: קריית אתא" disabled={busy} />
        <div className="space-y-1.5">
          <TextField
            id="branch-manager-phone"
            label="טלפון מנהל הסניף (לא חובה)"
            type="tel"
            ltr
            value={values.managerPhone}
            onChange={(managerPhone) => set({ managerPhone })}
            placeholder="0501234567"
            disabled={busy}
          />
          <Hint>מופיע בנוהל הבטיחות שהצוות רואה.</Hint>
        </div>
        <div className="space-y-1.5">
          <TextField
            id="branch-arbox"
            label="שם המיקום ב-Arbox (לא חובה)"
            value={values.arboxName}
            onChange={(arboxName) => set({ arboxName })}
            placeholder="כפי שמופיע בדוח הלקוחות של Arbox"
            disabled={busy}
          />
          <Hint>כשהשם תואם, הסנכרון הלילי משייך מתאמנים חדשים לסניף הזה אוטומטית.</Hint>
        </div>
        <div className="space-y-1.5">
          <TextField
            id="branch-single-price"
            label="מחיר אימון בודד, בשקלים (לא חובה)"
            type="number"
            step="any"
            value={values.singlePrice}
            onChange={(singlePrice) => set({ singlePrice })}
            placeholder="לפי תעריף כרטיסיית 10"
            disabled={busy}
          />
          <Hint>משמש רק לחישוב החזר בביטול כרטיסייה. ריק: מחיר כרטיסיית 10 חלקי 10.</Hint>
        </div>
        <div className="divide-y divide-forest/10 border-y border-forest/10">
          <Toggle
            id="branch-active"
            label="סניף פעיל"
            hint="סניף לא פעיל לא מופיע בבחירה, אבל השיוכים וההיסטוריה נשמרים."
            checked={values.isActive}
            onChange={(isActive) => set({ isActive })}
            disabled={busy}
          />
          <Toggle
            id="branch-online"
            label="סניף אונליין"
            hint="המתאמנים בו מתאמנים מרחוק, על אימונים שהצוות בונה להם. הם לא רואים מבדקים, דירוג והזמנת אימונים."
            checked={values.isOnline}
            onChange={(isOnline) => set({ isOnline })}
            disabled={busy}
          />
        </div>
        <PanelButtons label={branch ? "שמירה" : "יצירת הסניף"} busy={busy} disabled={values.name.trim() === ""} onCancel={onClose} />
      </form>
    </Card>
  );
}

function Hint({ children }: { children: string }) {
  return <p className="text-[13px] leading-snug text-muted-foreground">{children}</p>;
}

function Toggle({
  id,
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="space-y-1">
        <Label htmlFor={id}>{label}</Label>
        <Hint>{hint}</Hint>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}
