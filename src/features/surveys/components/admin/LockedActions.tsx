"use client";

import { useRouter } from "next/navigation";
import { CircleStop, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CloseSurveyDialog } from "./CloseSurveyDialog";

interface LockedActionsProps {
  surveyId: string;
  /** The Survey is open: one that already ended by date has nothing to close. */
  canClose: boolean;
  saving: boolean;
  onSave: () => void;
}

/** Close now (after a confirmation, while the Survey is open) and save, for a Survey that has Responses. */
export function LockedActions({ surveyId, canClose, saving, onSave }: LockedActionsProps) {
  const router = useRouter();
  return (
    <>
      {canClose && (
        <CloseSurveyDialog
          surveyId={surveyId}
          onSuccess={() => router.push(`/admin/surveys/${surveyId}`)}
          trigger={
            <Button type="button" variant="outline" size="tap" className="font-bold">
              <CircleStop aria-hidden="true" />
              סגירה עכשיו
            </Button>
          }
        />
      )}
      <Button type="button" variant="brand" size="tap" className="font-bold" disabled={saving} onClick={onSave}>
        {saving && <Loader2 aria-hidden="true" className="animate-spin" />}
        שמירה
      </Button>
    </>
  );
}
