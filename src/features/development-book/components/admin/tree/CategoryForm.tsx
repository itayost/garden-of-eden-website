"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCategory,
  updateCategory,
  type AdminBookCategory,
} from "@/features/development-book/lib/actions/admin-book-categories";

const FIELD = "h-11 rounded-xl";

interface CategoryFormProps {
  /** Null for a new one. */
  category: AdminBookCategory | null;
  onClose: () => void;
  /** With the saved category's id, so a new one opens. */
  onSaved: (id: string | undefined) => void;
}

/** A category's name, address and icon, in place of its card. */
export function CategoryForm({ category, onClose, onSaved }: CategoryFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(category?.nameHe ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [icon, setIcon] = useState(category?.icon ?? "");

  const save = () =>
    startTransition(async () => {
      const input = { slug: slug.trim(), name_he: name.trim(), icon: icon.trim() || undefined };
      const result = category ? await updateCategory(category.id, input) : await createCategory(input);
      if ("error" in result) {
        toast.error(Object.values(result.fieldErrors ?? {})[0]?.[0] ?? result.error);
        return;
      }
      toast.success(category ? "הקטגוריה עודכנה" : "הקטגוריה נוספה");
      router.refresh();
      onSaved(result.categoryId);
    });

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead
        title={category ? `עריכת הקטגוריה ${category.nameHe}` : "קטגוריה חדשה"}
        back="חזרה לספר"
        onClose={onClose}
        disabled={pending}
      />
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="cat-name">שם הקטגוריה</Label>
          <Input id="cat-name" className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="למשל: ניהול כדור" disabled={pending} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cat-slug">כתובת, באנגלית</Label>
          <Input
            id="cat-slug"
            className={FIELD}
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
            placeholder="ball-control"
            dir="ltr"
            disabled={pending}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cat-icon">אייקון (לא חובה)</Label>
          <Input id="cat-icon" className={FIELD} value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="soccer-ball" dir="ltr" disabled={pending} />
        </div>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" variant="brand" size="tap" className="flex-1 lg:max-w-48" disabled={pending || !slug.trim() || !name.trim()}>
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            שמירה
          </Button>
          <Button type="button" variant="outline" size="tap" onClick={onClose} disabled={pending}>
            ביטול
          </Button>
        </div>
      </form>
    </Card>
  );
}
