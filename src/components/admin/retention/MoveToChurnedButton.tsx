"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Check, Loader2, UserMinus } from "lucide-react";

const BUTTON_CLASS = "h-11 gap-1.5 rounded-xl px-3 font-bold xl:h-10";

interface MoveToChurnedButtonProps {
  readonly traineeName: string;
  readonly endDate: string;
  readonly alreadyMoved: boolean;
  readonly onConfirm: () => Promise<void>;
}

export function MoveToChurnedButton({
  traineeName,
  endDate,
  alreadyMoved,
  onConfirm,
}: MoveToChurnedButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (alreadyMoved) {
    return (
      <Button
        variant="outline"
        disabled
        className={BUTTON_CLASS}
      >
        <Check aria-hidden="true" />
        הועבר
      </Button>
    );
  }

  if (!endDate) {
    return (
      <Button
        variant="outline"
        disabled
        title="אין תאריך סיום"
        className={BUTTON_CLASS}
      >
        <UserMinus aria-hidden="true" />
        העבר
      </Button>
    );
  }

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className={BUTTON_CLASS}>
          <UserMinus aria-hidden="true" />
          העבר
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>להעביר ללקוחות שעזבו?</AlertDialogTitle>
          <AlertDialogDescription>
            הרשומה של <span className="font-semibold">{traineeName}</span> תועתק
            לטאב &ldquo;לקוחות שעזבו&rdquo; כולל תאריך הסיום וההערה. ניתן יהיה
            לערוך או למחוק אותה משם.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>ביטול</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleConfirm();
            }}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 ms-2 animate-spin" />
                מעביר...
              </>
            ) : (
              "העבר"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
