"use client";

import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ConfirmProps {
  title: string;
  about: React.ReactNode;
  confirm: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** One yes or no question, open while mounted. */
export function ConfirmDialog({ title, about, confirm, onConfirm, onClose }: ConfirmProps) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{about}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>ביטול</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={onConfirm}>
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * Leaving with unsaved work asks first; closing the tab is the browser's own
 * question. `leave` runs what leads away, at once when nothing is unsaved.
 */
export function useLeaveGuard(changed: boolean) {
  const [waiting, setWaiting] = useState<{ run: () => void } | null>(null);
  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const leave = (run: () => void) => (changed ? setWaiting({ run }) : run());
  const question = waiting && (
    <ConfirmDialog
      title="יש שינויים שלא נשמרו"
      about="אם ממשיכים עכשיו, השינויים יימחקו."
      confirm="להמשיך בלי לשמור"
      onConfirm={waiting.run}
      onClose={() => setWaiting(null)}
    />
  );
  return { leave, question };
}
