"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { PanelButtons } from "@/components/admin/lists/PanelButtons";
import { AreaField, TextField } from "@/components/admin/lists/TextFields";
import { Card } from "@/components/ui/card";
import { createCourse } from "@/features/course/lib/actions/admin-course-structure";
import { useServerAct } from "@/hooks/useServerAct";

interface NewCoursePanelProps {
  onClose: () => void;
  onDirty: (dirty: boolean) => void;
  onCreated: (slug: string) => void;
}

/** A new course: a name, a draft until it has a published lesson. */
export function NewCoursePanel({ onClose, onDirty, onCreated }: NewCoursePanelProps) {
  const { busy, run } = useServerAct();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const dirty = title !== "" || description !== "";
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead title="קורס חדש" back="חזרה לקורסים" onClose={onClose} disabled={busy} />
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            async (): Promise<{ error?: string; slug?: string }> => createCourse(title, description.trim() || null),
            (result) => {
              toast.success("הקורס נוצר");
              onClose();
              if (result.slug) onCreated(result.slug);
            },
          );
        }}
      >
        <TextField id="new-course-title" label="שם הקורס" value={title} onChange={setTitle} placeholder="למשל: כושר בבית" disabled={busy} />
        <AreaField id="new-course-description" label="תיאור (לא חובה)" value={description} onChange={setDescription} rows={3} disabled={busy} />
        <p className="text-[13px] text-muted-foreground">הקורס נוצר כטיוטה. אפשר לפרסם אותו אחרי שיהיה בו שיעור מפורסם.</p>
        <PanelButtons label="יצירת הקורס" busy={busy} disabled={title.trim() === ""} onCancel={onClose} />
      </form>
    </Card>
  );
}
