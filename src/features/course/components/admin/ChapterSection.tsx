"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { RowMenu } from "@/components/admin/lists/RowMenu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  reorderChapters,
  type AdminCourseChapter,
  type AdminCourseLesson,
} from "@/features/course/lib/actions/admin-course";
import { deleteChapter } from "@/features/course/lib/actions/admin-course-structure";
import { publishedLabel } from "@/features/course/lib/course-outline";
import { formatDuration } from "@/features/course/lib/progress-utils";
import type { LessonUploads } from "@/features/course/lib/useLessonUploads";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { useServerAct } from "@/hooks/useServerAct";
import { cn } from "@/lib/utils";
import { moveOne } from "@/lib/utils/collections";
import { chapterPanel, courseRowId, newLessonPanel } from "./course-panels";

interface ChapterSectionProps {
  chapter: AdminCourseChapter;
  index: number;
  chapters: readonly AdminCourseChapter[];
  courseId: string;
  unfolded: boolean;
  onToggle: () => void;
  /** What is open beside the list. */
  openPanel: string | null;
  onOpen: (panel: string) => void;
  uploads: LessonUploads;
}

/** A chapter that folds: its own actions in the head, a row per lesson under it. */
export function ChapterSection({ chapter, index, chapters, courseId, unfolded, onToggle, openPanel, onOpen, uploads }: ChapterSectionProps) {
  const router = useRouter();
  const listId = useId();
  const { busy, run } = useServerAct();
  const [deleting, setDeleting] = useState(false);
  const first = index === 0;
  const last = index === chapters.length - 1;
  const empty = chapter.lessons.length === 0;
  const seconds = chapter.lessons.reduce((sum, lesson) => sum + lesson.durationSec, 0);

  const move = (step: -1 | 1) =>
    run(() => reorderChapters(courseId, moveOne(chapters, index, step).map((entry) => entry.id)));
  const edit = () => onOpen(chapterPanel(chapter.id));

  return (
    <section id={courseRowId(chapterPanel(chapter.id))} className="border-t border-forest/10" aria-label={chapter.titleHe}>
      <div className="flex items-center gap-1 pe-2">
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={unfolded}
            aria-controls={listId}
            onClick={onToggle}
            className="flex min-h-[60px] w-full items-center gap-3 py-2.5 ps-4 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <ChevronDown className={cn("size-4 shrink-0 transition-transform", unfolded && "rotate-180")} aria-hidden="true" />
            <span className="min-w-0">
              <span className="block break-words font-bold">{chapter.titleHe}</span>
              <span className="block text-[13px] text-muted-foreground">
                {publishedLabel(chapter.lessons)}
                {seconds > 0 && <span className="tabular-nums"> · {formatDuration(seconds)}</span>}
              </span>
              {chapter.needsTitle && <NeedsLook>חסר שם</NeedsLook>}
            </span>
          </button>
        </h3>
        <span className="hidden shrink-0 items-center gap-0.5 lg:flex">
          <MoveButtons name={`הפרק ${chapter.titleHe}`} first={first} last={last} busy={busy} onMove={move} />
          <Button variant="ghost" size="icon" onClick={edit} aria-label={`עריכת הפרק ${chapter.titleHe}`}>
            <Pencil aria-hidden="true" />
          </Button>
          {empty && (
            <Button variant="ghost" size="icon" onClick={() => setDeleting(true)} aria-label={`מחיקת הפרק ${chapter.titleHe}`}>
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        </span>
        <RowMenu label={`פעולות על הפרק ${chapter.titleHe}`} disabled={busy}>
          <DropdownMenuItem onSelect={edit}>
            <Pencil aria-hidden="true" />
            עריכה
          </DropdownMenuItem>
          <DropdownMenuItem disabled={first} onSelect={() => move(-1)}>
            <ArrowUp aria-hidden="true" />
            העברה למעלה
          </DropdownMenuItem>
          <DropdownMenuItem disabled={last} onSelect={() => move(1)}>
            <ArrowDown aria-hidden="true" />
            העברה למטה
          </DropdownMenuItem>
          {empty && (
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
              <Trash2 aria-hidden="true" />
              מחיקה
            </DropdownMenuItem>
          )}
        </RowMenu>
      </div>

      <div id={listId} hidden={!unfolded} className="border-t border-forest/10">
        {chapter.lessons.length > 0 && (
          <ul className="divide-y divide-forest/10 border-b border-forest/10">
            {chapter.lessons.map((lesson, place) => (
              <li key={lesson.id} id={courseRowId(lesson.id)}>
                <LessonRow
                  lesson={lesson}
                  number={place + 1}
                  open={lesson.id === openPanel}
                  uploadPercent={uploads[lesson.id]}
                  onOpen={() => onOpen(lesson.id)}
                />
              </li>
            ))}
          </ul>
        )}
        <div className="px-3.5 py-2">
          <Button
            id={courseRowId(newLessonPanel(chapter.id))}
            variant="ghost"
            className="h-11 rounded-xl font-bold lg:h-10"
            onClick={() => onOpen(newLessonPanel(chapter.id))}
          >
            <Plus aria-hidden="true" />
            הוספת שיעור
          </Button>
        </div>
      </div>

      {deleting && (
        <DeleteConfirmDialog
          title={`למחוק את הפרק "${chapter.titleHe}"?`}
          description="אי אפשר לשחזר."
          confirmLabel="מחיקה"
          successMessage="הפרק נמחק"
          errorMessage="מחיקת הפרק נכשלה"
          onDelete={() => deleteChapter(chapter.id)}
          onSuccess={() => router.refresh()}
          onClose={() => setDeleting(false)}
        />
      )}
    </section>
  );
}

function LessonRow({
  lesson,
  number,
  open,
  uploadPercent,
  onOpen,
}: {
  lesson: AdminCourseLesson;
  number: number;
  open: boolean;
  uploadPercent: number | undefined;
  onOpen: () => void;
}) {
  const hasVideo = lesson.videoPath !== null;
  return (
    <button
      type="button"
      aria-current={open ? "true" : undefined}
      onClick={onOpen}
      className={cn(
        "flex min-h-14 w-full items-center gap-3 py-2 pe-3.5 ps-4 text-start leading-snug outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        open ? "bg-chip" : "hover:bg-chip/40",
      )}
    >
      <span className="w-5 shrink-0 text-sm tabular-nums text-muted-foreground">{number}</span>
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold">{lesson.titleHe}</span>
        {hasVideo && <span className="block text-[13px] tabular-nums text-muted-foreground">{formatDuration(lesson.durationSec)}</span>}
      </span>
      <span className="flex shrink-0 flex-wrap items-center justify-end gap-x-2.5 gap-y-1 max-lg:max-w-[45%]">
        {uploadPercent !== undefined ? (
          <span className="text-[13px] font-semibold tabular-nums">מעלה {uploadPercent}%</span>
        ) : (
          !hasVideo && <NeedsLook>אין וידאו</NeedsLook>
        )}
        {lesson.needsTitle && <NeedsLook>חסר שם</NeedsLook>}
        {!lesson.isPublished && <StateChip>טיוטה</StateChip>}
      </span>
      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}
