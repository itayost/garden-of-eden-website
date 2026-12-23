"use client";

import { ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The head of a form opened beside its list: on a phone, where it takes the
 * list's place, the way back; on a computer the title and a close button.
 */
export function PanelHead({
  title,
  back,
  onClose,
  disabled,
}: {
  title: React.ReactNode;
  /** "חזרה לסרטונים". */
  back: string;
  onClose: () => void;
  disabled?: boolean;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onClose}
        disabled={disabled}
        className="-mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        {back}
      </button>
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 break-words text-lg font-bold leading-snug">{title}</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-mt-1 max-lg:hidden"
          aria-label="סגירה"
          onClick={onClose}
          disabled={disabled}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
