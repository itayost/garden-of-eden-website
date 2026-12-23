"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { PanelButtons } from "@/components/admin/lists/PanelButtons";
import { TextField } from "@/components/admin/lists/TextFields";
import { Card } from "@/components/ui/card";
import { renameChapter, type AdminCourseChapter, type CourseActionResult } from "@/features/course/lib/actions/admin-course";
import { createChapter } from "@/features/course/lib/actions/admin-course-structure";
import { useServerAct } from "@/hooks/useServerAct";

interface ChapterFormProps {
  courseId: string;
  /** Null for a new one. */
  chapter: AdminCourseChapter | null;
  onClose: () => void;
  onDirty: (dirty: boolean) => void;
  /** With a new chapter's id. */
  onSaved: (chapterId: string | undefined) => void;
}

/** A chapter's name and second line. */
export function ChapterForm({ courseId, chapter, onClose, onDirty, onSaved }: ChapterFormProps) {
  const { busy, run } = useServerAct();
  const [title, setTitle] = useState(chapter?.titleHe ?? "");
  const [subtitle, setSubtitle] = useState(chapter?.subtitleHe ?? "");
  const dirty = title !== (chapter?.titleHe ?? "") || subtitle !== (chapter?.subtitleHe ?? "");
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const save = () =>
    run(
      async (): Promise<CourseActionResult & { chapterId?: string }> =>
        chapter ? renameChapter(chapter.id, title, subtitle.trim() || null) : createChapter(courseId, title, subtitle.trim() || null),
      (result) => {
        toast.success(chapter ? "הפרק עודכן" : "הפרק נוסף");
        onSaved(result.chapterId);
      },
    );

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead title={chapter ? "עריכת הפרק" : "פרק חדש"} back="חזרה לקורס" onClose={onClose} disabled={busy} />
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <TextField id="chapter-title" label="שם הפרק" value={title} onChange={setTitle} disabled={busy} />
        <TextField id="chapter-subtitle" label="כותרת משנה (לא חובה)" value={subtitle} onChange={setSubtitle} disabled={busy} />
        <PanelButtons label={chapter ? "שמירה" : "הוספת הפרק"} busy={busy} disabled={title.trim() === ""} onCancel={onClose} />
      </form>
    </Card>
  );
}
