"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ListWithPanel } from "@/components/admin/lists/ListWithPanel";
import { LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { BrandProgress } from "@/components/ui/brand-progress";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CourseProgressReport } from "@/features/course/lib/actions/course-progress-report";
import { chapterProgressLabel, type TraineeCourseProgress } from "@/features/course/lib/lesson-views";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import { useEditPanel } from "@/hooks/useEditPanel";
import { formatIsoDay } from "@/lib/utils/date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { ProgressCard } from "./ProgressCard";

const rowId = (id: string) => `course-trainee-${id}`;
const lastViewed = (trainee: TraineeCourseProgress) =>
  trainee.lastViewedAt ? formatIsoDay(israelDateStr(trainee.lastViewedAt)) : null;

/** Everyone in the course, who finished most first, and beside them one trainee chapter by chapter. */
export function TraineeProgress({ report, courseSlug }: { report: CourseProgressReport; courseSlug: string }) {
  const { openId, open, close, panel } = useEditPanel(rowId);
  const { trainees, lessonTotal } = report;
  const picked = trainees.find((trainee) => trainee.userId === openId) ?? null;

  return (
    <ListWithPanel
      panelRef={panel}
      panel={picked && <TraineeCard trainee={picked} lessonTotal={lessonTotal} onClose={close} />}
      list={
        <ProgressCard report={report} courseSlug={courseSlug} view="trainees">
          {trainees.length === 0 ? (
            <p className={LIST_EMPTY_CLASS}>אין מתאמנים להצגה.</p>
          ) : (
            <>
              <Table className={`hidden lg:table ${LIST_TABLE_CLASS}`}>
                <TableHeader>
                  <TableRow>
                    <TableHead>מתאמן</TableHead>
                    <TableHead className="w-[42%]">שיעורים שסיים</TableHead>
                    <TableHead className="w-32">צפייה אחרונה</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trainees.map((trainee) => (
                    <TableRow
                      key={trainee.userId}
                      data-state={trainee.userId === openId ? "selected" : undefined}
                      className="cursor-pointer data-[state=selected]:bg-chip"
                      onClick={() => open(trainee.userId)}
                    >
                      <TableCell className="whitespace-normal">
                        <button
                          type="button"
                          onClick={() => open(trainee.userId)}
                          className="rounded text-start font-semibold leading-snug outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {trainee.fullName}
                        </button>
                        <Branches trainee={trainee} />
                      </TableCell>
                      <TableCell>
                        <Done trainee={trainee} lessonTotal={lessonTotal} />
                      </TableCell>
                      <TableCell className="tabular-nums">{lastViewed(trainee)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <ul className="divide-y divide-forest/10 border-t border-forest/10 lg:hidden">
                {trainees.map((trainee) => (
                  <li key={trainee.userId} id={rowId(trainee.userId)}>
                    <button
                      type="button"
                      onClick={() => open(trainee.userId)}
                      className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-semibold">{trainee.fullName}</span>
                        <Branches trainee={trainee} />
                        <Done trainee={trainee} lessonTotal={lessonTotal} />
                      </span>
                      <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{lastViewed(trainee)}</span>
                      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </ProgressCard>
      }
    />
  );
}

function Branches({ trainee }: { trainee: TraineeCourseProgress }) {
  if (trainee.branches.length === 0) return null;
  return <span className="block text-[13px] text-muted-foreground">{trainee.branches.join(", ")}</span>;
}

/** How far they got: a bar in the middle, words at either end. */
function Done({ trainee, lessonTotal }: { trainee: TraineeCourseProgress; lessonTotal: number }) {
  if (!trainee.hasStarted) return <span className="text-sm text-muted-foreground">לא התחיל</span>;
  if (lessonTotal > 0 && trainee.doneCount >= lessonTotal) return <span className="text-sm text-muted-foreground">סיים הכל</span>;
  return (
    <span className="flex items-center gap-2.5">
      <BrandProgress
        value={trainee.doneCount}
        max={lessonTotal}
        size="sm"
        className="max-w-40"
        label={`${trainee.fullName}: ${trainee.doneCount} מתוך ${lessonTotal}`}
      />
      <span className="shrink-0 text-sm tabular-nums">
        {trainee.doneCount} מ-{lessonTotal}
      </span>
    </span>
  );
}

function TraineeCard({
  trainee,
  lessonTotal,
  onClose,
}: {
  trainee: TraineeCourseProgress;
  lessonTotal: number;
  onClose: () => void;
}) {
  const seen = lastViewed(trainee);
  return (
    <Card className="gap-3 p-4 lg:p-5">
      <PanelHead title={trainee.fullName} back="חזרה להתקדמות" onClose={onClose} />
      <p className="text-sm text-muted-foreground">
        {[...trainee.branches, `${trainee.doneCount} מ-${lessonTotal} שיעורים`].join(" · ")}
        {seen && <span className="block">צפייה אחרונה {seen}</span>}
      </p>
      {trainee.hasStarted ? (
        <dl className="divide-y divide-forest/10 border-y border-forest/10">
          {trainee.chapters.map((chapter) => (
            <div key={chapter.chapterId} className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="min-w-0 break-words">{chapter.titleHe}</dt>
              <dd className="shrink-0 text-sm text-muted-foreground">{chapterProgressLabel(chapter)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="border-t border-forest/10 pt-3 text-sm">עוד לא צפה באף שיעור.</p>
      )}
      <Link href={`/admin/users/${trainee.userId}`} className={CARD_LINK_CLASS}>
        לדף המתאמן
      </Link>
    </Card>
  );
}
