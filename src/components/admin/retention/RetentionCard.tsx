"use client";

import { useId, useState, type ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface RetentionCardProps {
  name: ReactNode;
  under?: ReactNode;
  /** When it ends, at the far side. */
  ends?: ReactNode;
  /** Chips and the small facts, in one wrapping line. */
  facts?: ReactNode;
  /** The note, once there is one. */
  note?: ReactNode;
  /** Calls and messages: the row's everyday work. */
  actions: ReactNode;
  /** What is changed now and then, behind "...". */
  more?: ReactNode;
}

/** A retention row on a phone or a small computer, where the table does not fit. */
export function RetentionCard({ name, under, ends, facts, note, actions, more }: RetentionCardProps) {
  const [open, setOpen] = useState(false);
  const moreId = useId();
  return (
    <li className={cn(LIST_CARD_CLASS, "space-y-3 p-3.5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 leading-snug">
          <p className="break-words text-base font-bold">{name}</p>
          {under && <p className="text-[13px] text-muted-foreground">{under}</p>}
        </div>
        {ends}
      </div>
      {facts && <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-muted-foreground">{facts}</div>}
      {note}
      <div className="flex flex-wrap gap-2">
        {actions}
        {more && (
          <Button
            type="button"
            variant="outline"
            className="size-11 rounded-xl p-0"
            aria-label="עוד פעולות"
            aria-expanded={open}
            aria-controls={moreId}
            onClick={() => setOpen((now) => !now)}
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        )}
      </div>
      {more && open && (
        <div id={moreId} className="space-y-3 border-t border-forest/10 pt-3">
          {more}
        </div>
      )}
    </li>
  );
}

/** The cards' list; the table takes over from `xl`. */
export function RetentionCards({ children }: { children: ReactNode }) {
  return <ul className="grid items-start gap-3 md:grid-cols-2 xl:hidden">{children}</ul>;
}
