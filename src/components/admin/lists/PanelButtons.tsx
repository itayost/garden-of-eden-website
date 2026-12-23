"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** The foot of a form opened beside its list: the one lime action, and the way out. */
export function PanelButtons({
  label = "שמירה",
  busy,
  disabled,
  onCancel,
}: {
  label?: string;
  busy: boolean;
  disabled?: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button type="submit" variant="brand" size="tap" className="flex-1" disabled={busy || disabled}>
        {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
        {label}
      </Button>
      <Button type="button" variant="outline" size="tap" onClick={onCancel} disabled={busy}>
        ביטול
      </Button>
    </div>
  );
}
