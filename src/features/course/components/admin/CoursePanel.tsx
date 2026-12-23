"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { PanelHead } from "@/components/admin/lists/PanelHead";
import { AreaField, TextField } from "@/components/admin/lists/TextFields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  renameCourse,
  setCoursePublished,
  type AdminCourse,
  type CourseActionResult,
} from "@/features/course/lib/actions/admin-course";
import { deleteCourse, moveCourse, updateCourseDescription } from "@/features/course/lib/actions/admin-course-structure";
import { publishCourseProblem } from "@/features/course/lib/course-admin-rules";
import { publishedLessonCount } from "@/features/course/lib/course-outline";
import { useServerAct } from "@/hooks/useServerAct";
import { CourseCoverUpload } from "./CourseCoverUpload";
import { PublishSwitch } from "./PublishSwitch";

interface CoursePanelProps {
  course: AdminCourse;
  /** Its place among the courses. */
  first: boolean;
  last: boolean;
  onClose: () => void;
  onDirty: (dirty: boolean) => void;
}

/** The course itself: cover, name, description, whether it is out, its place, and deleting an empty one. */
export function CoursePanel({ course, first, last, onClose, onDirty }: CoursePanelProps) {
  const router = useRouter();
  const { busy, run } = useServerAct();
  const [title, setTitle] = useState(course.titleHe);
  const [description, setDescription] = useState(course.descriptionHe ?? "");
  const [published, setPublished] = useState(course.isPublished);
  const renamed = title.trim() !== course.titleHe;
  const described = description.trim() !== (course.descriptionHe ?? "").trim();
  const dirty = renamed || described || published !== course.isPublished;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const save = async (): Promise<CourseActionResult> => {
    if (renamed || course.needsTitle) {
      const result = await renameCourse(course.id, title);
      if ("error" in result) return result;
    }
    if (described) {
      const result = await updateCourseDescription(course.id, description.trim() || null);
      if ("error" in result) return result;
    }
    return published === course.isPublished ? { success: true } : setCoursePublished(course.id, published);
  };

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <PanelHead title="פרטי הקורס" back="חזרה לקורס" onClose={onClose} disabled={busy} />
      <CourseCoverUpload courseId={course.id} coverUrl={course.coverUrl} />
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(save, () => toast.success("הקורס נשמר"));
        }}
      >
        <TextField id="course-title" label="שם הקורס" value={title} onChange={setTitle} disabled={busy} />
        <AreaField id="course-description" label="תיאור" value={description} onChange={setDescription} rows={3} disabled={busy} />
        <PublishSwitch
          checked={published}
          onChange={setPublished}
          problem={publishCourseProblem({ needsTitle: title.trim() === "", publishedLessons: publishedLessonCount(course.chapters) })}
          hint="המתאמנים רואים את הקורס"
          disabled={busy}
        />
        <div className="flex items-center justify-between gap-3 border-t border-forest/10 pt-3.5">
          <span className="font-semibold">מקום ברשימת הקורסים</span>
          <span className="flex">
            <MoveButtons
              name={`הקורס ${course.titleHe}`}
              first={first}
              last={last}
              busy={busy}
              onMove={(step) => run(() => moveCourse(course.id, step === 1 ? "down" : "up"))}
            />
          </span>
        </div>
        <Button
          type="submit"
          variant="brand"
          size="tap"
          className="w-full"
          disabled={busy || title.trim() === "" || (!dirty && !course.needsTitle)}
        >
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          שמירה
        </Button>
      </form>
      {course.chapters.length > 0 ? (
        <p className="text-[13px] text-muted-foreground">קורס אפשר למחוק רק כשהוא ריק.</p>
      ) : (
        <DeleteConfirmDialog
          title={`למחוק את הקורס "${course.titleHe}"?`}
          description="אי אפשר לשחזר."
          confirmLabel="מחיקה"
          successMessage="הקורס נמחק"
          errorMessage="מחיקת הקורס נכשלה"
          onDelete={() => deleteCourse(course.id)}
          onSuccess={() => {
            onClose();
            router.push("/admin/course");
            router.refresh();
          }}
          trigger={
            <Button type="button" variant="outline" size="tap" className="w-full text-destructive" disabled={busy}>
              <Trash2 aria-hidden="true" />
              מחיקת הקורס
            </Button>
          }
        />
      )}
    </Card>
  );
}
