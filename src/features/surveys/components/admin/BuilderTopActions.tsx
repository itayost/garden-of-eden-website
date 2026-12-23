"use client";

import { useState } from "react";
import { Eye, Trash2 } from "lucide-react";

import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { DeleteSurveyDialog } from "./DeleteSurveyDialog";
import { PageMenu } from "./PageMenu";

interface BuilderTopActionsProps {
  /** Null while the Survey has never been saved: there is nothing to delete yet. */
  savedId: string | null;
  published: boolean;
  canPreview: boolean;
  onPreview: () => void;
}

/** Beside the title: the preview, and "..." with the deletion. */
export function BuilderTopActions({ savedId, published, canPreview, onPreview }: BuilderTopActionsProps) {
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <TopBarActions>
        <Button
          type="button"
          variant="outline"
          className={cn(TOP_BAR_BUTTON_CLASS, "max-lg:size-11 max-lg:px-0")}
          aria-label="תצוגה מקדימה"
          disabled={!canPreview}
          onClick={onPreview}
        >
          <Eye aria-hidden="true" />
          <span className="max-lg:hidden">תצוגה מקדימה</span>
        </Button>
        {savedId !== null && (
          <PageMenu>
            <DropdownMenuItem className="max-lg:min-h-11" variant="destructive" onSelect={() => setDeleting(true)}>
              <Trash2 aria-hidden="true" />
              {published ? "מחיקת הסקר" : "מחיקת הטיוטה"}
            </DropdownMenuItem>
          </PageMenu>
        )}
      </TopBarActions>
      {deleting && savedId !== null && (
        <DeleteSurveyDialog surveyId={savedId} responseCount={0} onClose={() => setDeleting(false)} />
      )}
    </>
  );
}
