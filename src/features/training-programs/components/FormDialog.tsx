"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SheetDialogContent } from "@/components/ui/sheet-dialog";

interface FormDialogProps {
  title: string;
  about?: string;
  submit: string;
  pending?: boolean;
  /** Why it cannot be sent yet, said above the button. */
  problem?: string | null;
  onSubmit: () => void;
  onClose: () => void;
  /** Beside the button, such as a delete. */
  aside?: React.ReactNode;
  children: React.ReactNode;
}

/** A short form over the page: a sheet on a phone, its one button always in reach. */
export function FormDialog({ title, about, submit, pending = false, problem, onSubmit, onClose, aside, children }: FormDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <SheetDialogContent dir="rtl" {...(about ? {} : { "aria-describedby": undefined })}>
        <DialogHeader className="px-4 pt-4 pb-3 text-start sm:px-6 sm:pt-6">
          <DialogTitle className="pe-8">{title}</DialogTitle>
          {about && <DialogDescription>{about}</DialogDescription>}
        </DialogHeader>
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <fieldset disabled={pending} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pt-0.5 pb-4 sm:px-6">
            {children}
          </fieldset>
          <div className="space-y-2 border-t border-forest/10 px-4 py-3 sm:px-6">
            {problem && (
              <p role="alert" className="text-sm text-destructive">
                {problem}
              </p>
            )}
            <div className="flex gap-2">
              <Button type="submit" size="tap" className="flex-1 font-bold" disabled={pending}>
                {pending && <Loader2 className="animate-spin" />}
                {submit}
              </Button>
              {aside}
            </div>
          </div>
        </form>
      </SheetDialogContent>
    </Dialog>
  );
}
