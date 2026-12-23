"use client";

import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Held at the bottom while a long form has changes: say so, save them or drop them. */
export function SaveBar({ saving, onSave, onCancel }: { saving: boolean; onSave: () => void; onCancel: () => void }) {
  return (
    <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border-2 border-forest bg-white py-2.5 pe-2.5 ps-4">
      <span role="status" className="text-sm font-semibold">
        יש שינויים שלא נשמרו
      </span>
      <span className="flex shrink-0 gap-1.5">
        <Button type="button" variant="ghost" size="tap" className="max-lg:px-2.5" onClick={onCancel} disabled={saving}>
          ביטול
        </Button>
        <Button type="button" variant="brand" size="tap" onClick={onSave} disabled={saving}>
          {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
          שמירה
        </Button>
      </span>
    </div>
  );
}
