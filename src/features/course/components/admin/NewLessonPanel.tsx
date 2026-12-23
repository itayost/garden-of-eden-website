"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { PanelButtons } from "@/components/admin/lists/PanelButtons";
import { TextField } from "@/components/admin/lists/TextFields";
import { Card } from "@/components/ui/card";
import { createLesson, type AdminCourseChapter } from "@/features/course/lib/actions/admin-course";
import { useServerAct } from "@/hooks/useServerAct";

interface NewLessonPanelProps {
  chapter: AdminCourseChapter;
  onClose: () => void;
  onDirty: (dirty: boolean) => void;
  onCreated: (lessonId: string | undefined) => void;
}

/** A new lesson is only a name; it opens next, to take its video. */
export function NewLessonPanel({ chapter, onClose, onDirty, onCreated }: NewLessonPanelProps) {
  const { busy, run } = useServerAct();
  const [title, setTitle] = useState("");
  const dirty = title !== "";
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead title={`שיעור חדש בפרק ${chapter.titleHe}`} back="חזרה לקורס" onClose={onClose} disabled={busy} />
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            async (): Promise<{ error?: string; lessonId?: string }> => createLesson(chapter.id, title),
            (result) => {
              toast.success("השיעור נוסף. עכשיו מעלים לו וידאו.");
              onCreated(result.lessonId);
            },
          );
        }}
      >
        <TextField id="new-lesson-title" label="שם השיעור" value={title} onChange={setTitle} disabled={busy} />
        <PanelButtons label="הוספת השיעור" busy={busy} disabled={title.trim() === ""} onCancel={onClose} />
      </form>
    </Card>
  );
}
