"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleStop, Download, Pencil, Trash2 } from "lucide-react";

import { TOP_BAR_WIDE_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { CloseSurveyDialog } from "./CloseSurveyDialog";
import { DeleteSurveyDialog } from "./DeleteSurveyDialog";
import { PageMenu } from "./PageMenu";
import { downloadSurveyCsv } from "./survey-csv-download";

interface SurveyActionsProps {
  surveyId: string;
  /** Show "עריכה": the viewer may edit it and it was not closed early. */
  canEdit: boolean;
  /** Show "סגירה עכשיו": the viewer may edit it and it is open. */
  canClose: boolean;
  /** Show "מחיקה": an Admin, or a manager of a Survey nobody answered. */
  canDelete: boolean;
  /** Every Response, not only the ones in view: they all go with a deleted Survey. */
  responseCount: number;
  csvRows: Record<string, string>[];
  csvFileName: string;
}

/**
 * The results page's actions, in the top bar: edit and export as buttons on a
 * computer, the rest behind "..."; on a phone all of them are there. The
 * server refuses what the viewer may not do; this hides it.
 */
export function SurveyActions({
  surveyId,
  canEdit,
  canClose,
  canDelete,
  responseCount,
  csvRows,
  csvFileName,
}: SurveyActionsProps) {
  const router = useRouter();
  const [asking, setAsking] = useState<"close" | "delete" | null>(null);
  const editHref = `/admin/surveys/${surveyId}/edit`;
  const exportCsv = () => downloadSurveyCsv(csvRows, csvFileName);
  const nothingToExport = csvRows.length === 0;

  return (
    <>
      <TopBarActions>
        {canEdit && (
          <Button asChild variant="outline" className={TOP_BAR_WIDE_CLASS}>
            <Link href={editHref}>
              <Pencil aria-hidden="true" />
              עריכה
            </Link>
          </Button>
        )}
        <Button type="button" variant="outline" className={TOP_BAR_WIDE_CLASS} onClick={exportCsv} disabled={nothingToExport}>
          <Download aria-hidden="true" />
          ייצוא לאקסל
        </Button>
        <PageMenu className={canClose || canDelete ? undefined : "lg:hidden"}>
          {canEdit && (
            <DropdownMenuItem asChild className="min-h-11 lg:hidden">
              <Link href={editHref}>
                <Pencil aria-hidden="true" />
                עריכה
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="min-h-11 lg:hidden" onSelect={exportCsv} disabled={nothingToExport}>
            <Download aria-hidden="true" />
            ייצוא לאקסל
          </DropdownMenuItem>
          {canClose && (
            <DropdownMenuItem className="max-lg:min-h-11" onSelect={() => setAsking("close")}>
              <CircleStop aria-hidden="true" />
              סגירה עכשיו
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem className="max-lg:min-h-11" variant="destructive" onSelect={() => setAsking("delete")}>
              <Trash2 aria-hidden="true" />
              מחיקה
            </DropdownMenuItem>
          )}
        </PageMenu>
      </TopBarActions>
      {asking === "close" && (
        <CloseSurveyDialog surveyId={surveyId} onSuccess={() => router.refresh()} onClose={() => setAsking(null)} />
      )}
      {asking === "delete" && (
        <DeleteSurveyDialog surveyId={surveyId} responseCount={responseCount} onClose={() => setAsking(null)} />
      )}
    </>
  );
}
