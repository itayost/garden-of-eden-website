"use client";

import { Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface EntryMenuProps {
  /** What the entry is, for a screen reader: "פרגון, 20.12". */
  name: string;
  /** Left out where the viewer may not edit. */
  onEdit?: () => void;
  /** What editing is called here, such as "החלפת הקובץ". */
  editLabel?: string;
  /** Left out where the viewer may not delete. */
  onDelete?: () => void;
}

/** Editing and deleting one written entry, behind a quiet button at the row's end. */
export function EntryMenu({ name, onEdit, editLabel = "עריכה", onDelete }: EntryMenuProps) {
  const acts = [onEdit && editLabel, onDelete && "מחיקה"].filter(Boolean).join(" או ");
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="tap"
          className="w-11 shrink-0 px-0 has-[>svg]:px-0 lg:h-9 lg:w-9"
          aria-label={`${acts}, ${name}`}
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {onEdit && (
          <DropdownMenuItem className="min-h-11" onSelect={onEdit}>
            {editLabel}
          </DropdownMenuItem>
        )}
        {onDelete && (
          <DropdownMenuItem variant="destructive" className="min-h-11" onSelect={onDelete}>
            מחיקה
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
