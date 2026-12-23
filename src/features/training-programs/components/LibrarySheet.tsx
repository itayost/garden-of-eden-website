"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SheetDialogContent } from "@/components/ui/sheet-dialog";
import type { SessionBuilderRow } from "@/types/training-session";
import { LibraryPanel, type OwnKinds } from "./LibraryPanel";

interface LibrarySheetProps {
  letter: string;
  inDay: ReadonlySet<string>;
  own: OwnKinds | null;
  /** Says whether the exercise went in: a full workout takes no more. */
  onAdd: (row: SessionBuilderRow) => boolean;
  onClose: () => void;
}

/** The library below a wide screen: the whole phone, open until everything wanted was added. */
export function LibrarySheet({ letter, inDay, own, onAdd, onClose }: LibrarySheetProps) {
  const [added, setAdded] = useState(0);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <SheetDialogContent
        dir="rtl"
        aria-describedby={undefined}
        className="h-[100svh] max-h-none rounded-none sm:h-[85vh] sm:max-w-xl sm:rounded-lg"
        // The search would open the phone's keyboard over the list.
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader className="px-4 pt-4 pb-3 text-start sm:px-6 sm:pt-6">
          <DialogTitle className="text-xl">הוספה לבלוק {letter}</DialogTitle>
        </DialogHeader>
        <LibraryPanel
          letter={letter}
          inDay={inDay}
          own={own}
          onAdd={(row) => {
            if (onAdd(row)) setAdded((count) => count + 1);
          }}
          className="flex-1 px-4 pb-3 sm:px-6"
        />
        <div className="border-t border-forest/10 px-4 py-3 sm:px-6">
          <Button variant="brand" size="tap" className="h-12 w-full" onClick={onClose}>
            <Check />
            {added === 0 ? "סיום" : added === 1 ? "סיום, נוסף תרגיל אחד" : `סיום, נוספו ${added}`}
          </Button>
        </div>
      </SheetDialogContent>
    </Dialog>
  );
}
