"use client";

import type { ReactNode } from "react";

import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { closeSurveyAction } from "../../lib/actions/close-survey";

interface CloseSurveyDialogProps {
  surveyId: string;
  /** Runs once the Survey is closed: the page it sits on decides where to go next. */
  onSuccess: () => void;
  /** The button that opens it; left out when a menu item opened it. */
  trigger?: ReactNode;
  /** Opened by a menu item: open while mounted. */
  onClose?: () => void;
}

/** Closes an open Survey now, after a confirmation. A Survey closed this way stays closed. */
export function CloseSurveyDialog({ surveyId, onSuccess, trigger, onClose }: CloseSurveyDialogProps) {
  return (
    <DeleteConfirmDialog
      title="לסגור את הסקר עכשיו?"
      description="הסקר יפסיק לקבל תשובות, ואי אפשר לפתוח אותו שוב. התשובות שכבר נשלחו נשארות."
      confirmLabel="סגירה"
      loadingLabel="סוגר..."
      successMessage="הסקר נסגר"
      errorMessage="הסגירה נכשלה. נסו שוב."
      onDelete={() => closeSurveyAction(surveyId)}
      onSuccess={onSuccess}
      trigger={trigger}
      onClose={onClose}
    />
  );
}
