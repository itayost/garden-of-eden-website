"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ProductInput } from "@/lib/validations/plans-admin";
import type { PlanProduct } from "@/types/plans";
import { updateProductAction } from "../../lib/actions/admin-products";
import { ValidityField } from "./ValidityField";

interface ProductFormProps {
  product: PlanProduct;
  /** Something was changed and not saved yet. */
  onDirty: () => void;
  onClose: () => void;
}

const FIELD = "h-11 rounded-xl";

/** A product's price and terms, edited beside the catalog. */
export function ProductForm({ product, onDirty, onClose }: ProductFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<ProductInput>({
    name_he: product.name_he,
    blurb_he: product.blurb_he ?? "",
    price_ils: product.price_ils,
    sessions_total: product.sessions_total,
    duration_days: product.duration_days,
    once_per_trainee: product.once_per_trainee,
    gift_he: product.gift_he ?? "",
    is_active: product.is_active,
  });
  // Null while the validity typed cannot be saved; the field shows why.
  const [validDays, setValidDays] = useState<number | null>(product.duration_days);
  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => {
    onDirty();
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const save = () =>
    startTransition(async () => {
      if (validDays === null) return;
      const result = await updateProductAction(product.id, { ...form, duration_days: validDays });
      if ("error" in result) {
        const firstField = result.fieldErrors ? Object.values(result.fieldErrors)[0]?.[0] : undefined;
        toast.error(firstField ?? result.error);
        return;
      }
      toast.success("המסלול עודכן");
      router.refresh();
      onClose();
    });

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold leading-snug">{product.name_he}</h2>
        <Button variant="ghost" size="icon" className="-mt-1 max-lg:hidden" aria-label="סגירה" onClick={onClose} disabled={pending}>
          <X aria-hidden="true" />
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="p-name">שם</Label>
          <Input id="p-name" className={FIELD} value={form.name_he} onChange={(e) => set("name_he", e.target.value)} disabled={pending} />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="p-blurb">תיאור קצר</Label>
          <Input id="p-blurb" className={FIELD} value={form.blurb_he ?? ""} onChange={(e) => set("blurb_he", e.target.value)} disabled={pending} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-price">מחיר (₪)</Label>
          <Input id="p-price" type="number" inputMode="decimal" className={FIELD} value={form.price_ils} onChange={(e) => set("price_ils", Number(e.target.value))} disabled={pending} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="p-sessions">אימונים (ריק = לפי זמן)</Label>
          <Input
            id="p-sessions"
            type="number"
            inputMode="numeric"
            className={FIELD}
            value={form.sessions_total ?? ""}
            onChange={(e) => set("sessions_total", e.target.value === "" ? null : Number(e.target.value))}
            disabled={pending}
          />
        </div>
        <ValidityField
          initialDays={product.duration_days}
          disabled={pending}
          onChange={(days) => {
            onDirty();
            setValidDays(days);
          }}
        />
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="p-gift">מתנה</Label>
          <Input id="p-gift" className={FIELD} placeholder="לא חובה" value={form.gift_he ?? ""} onChange={(e) => set("gift_he", e.target.value)} disabled={pending} />
        </div>
      </div>
      <div className="divide-y divide-forest/10 border-t border-forest/10">
        <SwitchLine
          id="p-once"
          label="חד-פעמי לשחקן חדש"
          hint="כל שחקן יכול לקנות פעם אחת"
          checked={form.once_per_trainee}
          onChange={(v) => set("once_per_trainee", v)}
          disabled={pending}
        />
        <SwitchLine
          id="p-active"
          label="מוצג להרשמה"
          hint="כבוי: לא מופיע באתר ובהרשמה"
          checked={form.is_active}
          onChange={(v) => set("is_active", v)}
          disabled={pending}
        />
      </div>
      <div className="flex gap-2">
        <Button variant="brand" size="tap" className="flex-1" onClick={save} disabled={pending || validDays === null}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          שמירה
        </Button>
        <Button variant="ghost" size="tap" onClick={onClose} disabled={pending}>
          ביטול
        </Button>
      </div>
    </Card>
  );
}

interface SwitchLineProps {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
}

function SwitchLine({ id, label, hint, checked, onChange, disabled }: SwitchLineProps) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 py-2">
      <Label htmlFor={id} className="block leading-snug">
        {label}
        <span className="block text-[13px] font-normal text-muted-foreground">{hint}</span>
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}
