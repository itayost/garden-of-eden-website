"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { TextField } from "@/components/admin/lists/TextFields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  deleteLesson,
  renameLesson,
  reorderLessons,
  setLessonPublished,
  type AdminCourseChapter,
  type AdminCourseLesson,
  type CourseActionResult,
} from "@/features/course/lib/actions/admin-course";
import { publishLessonProblem } from "@/features/course/lib/course-outline";
import { useServerAct } from "@/hooks/useServerAct";
import { moveOne } from "@/lib/utils/collections";
import { LessonVideo } from "./LessonVideo";
import { PublishSwitch } from "./PublishSwitch";

interface LessonPanelProps {
  lesson: AdminCourseLesson;
  /** Its place in the chapter, from 0. */
  index: number;
  chapter: AdminCourseChapter;
  uploadPercent: number | undefined;
  onUpload: (file: File) => void;
  onClose: () => void;
  onDirty: (dirty: boolean) => void;
}

/** The open lesson: its video, its name, whether it is out, its place, and deleting it. */
export function LessonPanel({ lesson, index, chapter, uploadPercent, onUpload, onClose, onDirty }: LessonPanelProps) {
  const router = useRouter();
  const { busy, run } = useServerAct();
  const [title, setTitle] = useState(lesson.titleHe);
  const [published, setPublished] = useState(lesson.isPublished);
  const hasVideo = lesson.videoPath !== null;
  const uploading = uploadPercent !== undefined;
  const renamed = title.trim() !== lesson.titleHe;
  const dirty = renamed || published !== lesson.isPublished;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  /** The name first: a lesson with a made-up name cannot be published. */
  const save = async (): Promise<CourseActionResult> => {
    if (renamed || lesson.needsTitle) {
      const result = await renameLesson(lesson.id, title);
      if ("error" in result) return result;
    }
    return published === lesson.isPublished ? { success: true } : setLessonPublished(lesson.id, published);
  };

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead title={`שיעור ${index + 1}`} back="חזרה לקורס" onClose={onClose} disabled={busy} />
      <LessonVideo lesson={lesson} uploadPercent={uploadPercent} onUpload={onUpload} />
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(save, () => toast.success("השיעור נשמר"));
        }}
      >
        <TextField id="lesson-title" label="שם השיעור" value={title} onChange={setTitle} disabled={busy} />
        <PublishSwitch
          checked={published}
          onChange={setPublished}
          problem={publishLessonProblem({ titleHe: title, hasVideo })}
          hint="המתאמנים רואים את השיעור"
          disabled={busy}
        />
        <div className="flex items-center justify-between gap-3 border-t border-forest/10 pt-3.5">
          <span className="font-semibold">מקום בפרק</span>
          <span className="flex">
            <MoveButtons
              name={`השיעור ${lesson.titleHe}`}
              first={index === 0}
              last={index === chapter.lessons.length - 1}
              busy={busy}
              onMove={(step) =>
                run(() => reorderLessons(chapter.id, moveOne(chapter.lessons, index, step).map((entry) => entry.id)))
              }
            />
          </span>
        </div>
        <Button
          type="submit"
          variant={hasVideo ? "brand" : "outline"}
          size="tap"
          className="w-full"
          disabled={busy || title.trim() === "" || (!dirty && !lesson.needsTitle)}
        >
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          שמירה
        </Button>
      </form>
      <DeleteConfirmDialog
        title={`למחוק את השיעור "${lesson.titleHe}"?`}
        description="השיעור והווידאו שלו יימחקו לגמרי, וגם ההתקדמות שנרשמה למתאמנים בשיעור הזה."
        confirmLabel="מחיקה"
        successMessage="השיעור נמחק"
        errorMessage="המחיקה נכשלה"
        onDelete={() => deleteLesson(lesson.id)}
        onSuccess={() => {
          onClose();
          router.refresh();
        }}
        trigger={
          <Button type="button" variant="outline" size="tap" className="w-full text-destructive" disabled={busy || uploading}>
            <Trash2 aria-hidden="true" />
            מחיקת השיעור
          </Button>
        }
      />
    </Card>
  );
}
