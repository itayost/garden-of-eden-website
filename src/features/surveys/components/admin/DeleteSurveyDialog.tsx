"use client";

import { useRouter } from "next/navigation";

import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { deleteSurveyAction } from "../../lib/actions/delete-survey";
import { deleteDescription } from "../../lib/results-view";

interface DeleteSurveyDialogProps {
  surveyId: string;
  /** Every Response: they all go with the Survey, and the confirmation says how many. */
  responseCount: number;
  /** Opened by a menu item: open while mounted. */
  onClose: () => void;
}

/** Deletes a Survey after a confirmation that counts what goes with it, then goes back to the list. */
export function DeleteSurveyDialog({ surveyId, responseCount, onClose }: DeleteSurveyDialogProps) {
  const router = useRouter();
  return (
    <DeleteConfirmDialog
      title="למחוק את הסקר?"
      description={deleteDescription(responseCount)}
      confirmLabel="מחיקה"
      loadingLabel="מוחק..."
      successMessage="הסקר נמחק"
      errorMessage="המחיקה נכשלה. נסו שוב."
      onDelete={() => deleteSurveyAction(surveyId)}
      onSuccess={() => router.push("/admin/surveys")}
      onClose={onClose}
    />
  );
}
