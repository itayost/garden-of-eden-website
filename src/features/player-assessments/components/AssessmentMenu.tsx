"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { EntryMenu } from "@/features/player-page/components/EntryMenu";
import { softDeleteAssessmentAction } from "@/lib/actions/admin-assessments";
import { shortDate } from "@/lib/utils/iso-date";
import type { PlayerAssessment } from "@/types/assessment";

/** Editing one assessment and, for an admin, deleting it. */
export function AssessmentMenu({ assessment, canDelete }: { assessment: PlayerAssessment; canDelete: boolean }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const day = shortDate(assessment.assessment_date);
  return (
    <>
      <EntryMenu
        name={`מבדק מ-${day}`}
        onEdit={() => router.push(`/admin/assessments/${assessment.user_id}/${assessment.id}/edit`)}
        onDelete={canDelete ? () => setDeleting(true) : undefined}
      />
      {deleting && (
        <DeleteConfirmDialog
          title={`למחוק את המבדק מ-${day}?`}
          description="הוא ייעלם מההשוואה. אם הוא האחרון, הדירוג יחושב מהמבדק שלפניו."
          confirmLabel="מחיקה"
          successMessage="המבדק נמחק"
          errorMessage="שגיאה במחיקת המבדק"
          onDelete={() => softDeleteAssessmentAction(assessment.id)}
          onSuccess={() => router.refresh()}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}
