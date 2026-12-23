"use client";

import { useState } from "react";
import { Check, Ellipsis, Loader2, PauseCircle, Pencil, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmActionDialog } from "./ConfirmActionDialog";
import { HoldDialog } from "./HoldDialog";
import type { useReportActions } from "./useReportActions";

interface ReaderActionsProps {
  actions: ReturnType<typeof useReportActions>;
  /** Still waiting for approval: approve, edit and rewrite make sense. */
  open: boolean;
  canApprove: boolean;
  /** Why approving is refused, on the disabled button. */
  refusal: string | null;
  /** Another report follows this one in the list. */
  hasNext: boolean;
  canEdit: boolean;
  onEdit: () => void;
  canRewrite: boolean;
}

/**
 * The report's actions: approving first, then editing. Writing again and
 * holding stand beside them on a computer and wait behind "..." on a phone,
 * so approving stays one large button under the thumb.
 */
export function ReaderActions({
  actions,
  open,
  canApprove,
  refusal,
  hasNext,
  canEdit,
  onEdit,
  canRewrite,
}: ReaderActionsProps) {
  const { busy, locked } = actions;
  const [dialog, setDialog] = useState<"rewrite" | "hold" | null>(null);
  const close = (next: boolean) => setDialog((current) => (next ? current : null));

  return (
    <>
      {open && (
        <>
          <Button
            type="button"
            variant="brand"
            size="tap"
            onClick={actions.approve}
            disabled={!canApprove}
            title={refusal ?? undefined}
            className="max-lg:flex-1"
          >
            {busy === "approve" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
            {hasNext ? "אישור והבא" : "אישור"}
            <kbd className="ms-1 hidden rounded border border-forest/30 px-1 text-[11px] font-semibold lg:inline">A</kbd>
          </Button>
          <Button type="button" variant="outline" size="tap" onClick={onEdit} disabled={locked || !canEdit}>
            <Pencil aria-hidden="true" />
            עריכה
          </Button>
          <Button
            type="button"
            variant="outline"
            size="tap"
            onClick={() => setDialog("rewrite")}
            disabled={locked || !canRewrite}
            className="max-lg:hidden"
          >
            {busy === "rewrite" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
            כתיבה מחדש
          </Button>
          <DropdownMenu dir="rtl">
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="tap"
                disabled={locked}
                aria-label="כתיבה מחדש או עיכוב"
                className="w-11 px-0 has-[>svg]:px-0 lg:hidden"
              >
                <Ellipsis aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="min-w-44">
              <DropdownMenuItem className="min-h-11" disabled={!canRewrite} onSelect={() => setDialog("rewrite")}>
                כתיבה מחדש
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" onSelect={() => setDialog("hold")}>
                עיכוב
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
      <Button
        type="button"
        variant="ghost"
        size="tap"
        onClick={() => setDialog("hold")}
        disabled={locked}
        className={open ? "ms-auto max-lg:hidden" : "max-lg:flex-1"}
      >
        <PauseCircle aria-hidden="true" />
        עיכוב
      </Button>

      <ConfirmActionDialog
        open={dialog === "rewrite"}
        onOpenChange={close}
        title="לכתוב את הדוח מחדש?"
        description="המודל יכתוב את שני הטקסטים מאותו דף עובדות. הטקסט הנוכחי, כולל עריכות, יוחלף."
        confirmLabel="כתיבה מחדש"
        busyLabel="כותב..."
        onConfirm={actions.rewrite}
      />
      <HoldDialog open={dialog === "hold"} onOpenChange={close} onHold={actions.hold} />
    </>
  );
}
