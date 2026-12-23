"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { AttentionNote } from "@/components/admin/lists/AttentionNote";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { ListWithPanel } from "@/components/admin/lists/ListWithPanel";
import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { AdminCourse, CourseOption } from "@/features/course/lib/actions/admin-course";
import { courseSummary, missingTitleCount } from "@/features/course/lib/course-outline";
import { useLessonUploads } from "@/features/course/lib/useLessonUploads";
import { useEditPanel } from "@/hooks/useEditPanel";
import { useUnsavedWarning } from "@/hooks/useUnsavedWarning";
import { ChapterForm } from "./ChapterForm";
import { ChapterSection } from "./ChapterSection";
import { CourseNav } from "./CourseNav";
import { CoursePanel } from "./CoursePanel";
import { CourseThumb } from "./CourseThumb";
import { LessonPanel } from "./LessonPanel";
import { NewCoursePanel } from "./NewCoursePanel";
import { NewLessonPanel } from "./NewLessonPanel";
import {
  COURSE_PANEL,
  NEW_CHAPTER_PANEL,
  NEW_COURSE_PANEL,
  chapterPanel,
  courseRowId,
  newLessonPanel,
} from "./course-panels";

interface CourseScreenProps {
  /** Null when there is no course at the address asked for. */
  course: AdminCourse | null;
  /** The course asked for, also when it does not exist. */
  slug: string;
  courses: readonly CourseOption[];
}

/** One course for an admin: its chapters and lessons, and beside them whatever is open. */
export function CourseScreen({ course, slug, courses }: CourseScreenProps) {
  const router = useRouter();
  const { openId, open, show, close, mayLeave, dirty, setDirty, panel } = useEditPanel(courseRowId);
  const { uploads, upload } = useLessonUploads();
  const [openChapters, setOpenChapters] = useState<ReadonlySet<string>>(
    () => new Set(course?.chapters.slice(0, 1).map((chapter) => chapter.id)),
  );
  const uploading = Object.keys(uploads).length > 0;
  useUnsavedWarning(dirty || uploading);

  const chapters = course?.chapters ?? [];
  const place = courses.findIndex((option) => option.id === course?.id);
  const missingTitles = missingTitleCount(chapters);

  const mayLeavePage = () =>
    mayLeave() && (!uploading || window.confirm("העלאת הווידאו עוד לא הסתיימה. לעזוב בכל זאת?"));

  const unfold = (id: string) => setOpenChapters((now) => new Set([...now, id]));
  const toggleChapter = (id: string) =>
    setOpenChapters((now) => (now.has(id) ? new Set([...now].filter((other) => other !== id)) : new Set([...now, id])));

  const chapterAdded = (chapterId: string | undefined) => {
    if (chapterId) unfold(chapterId);
    close();
  };

  const panelContent = () => {
    if (openId === NEW_COURSE_PANEL) {
      return <NewCoursePanel onClose={close} onDirty={setDirty} onCreated={(slug) => router.push(`/admin/course?course=${slug}`)} />;
    }
    if (!course || openId === null) return null;
    if (openId === COURSE_PANEL) {
      return (
        <CoursePanel
          course={course}
          first={place === 0}
          last={place === courses.length - 1}
          onClose={close}
          onDirty={setDirty}
        />
      );
    }
    if (openId === NEW_CHAPTER_PANEL) {
      return <ChapterForm courseId={course.id} chapter={null} onClose={close} onDirty={setDirty} onSaved={chapterAdded} />;
    }
    for (const chapter of chapters) {
      if (openId === chapterPanel(chapter.id)) {
        return <ChapterForm key={chapter.id} courseId={course.id} chapter={chapter} onClose={close} onDirty={setDirty} onSaved={close} />;
      }
      if (openId === newLessonPanel(chapter.id)) {
        return (
          <NewLessonPanel
            key={chapter.id}
            chapter={chapter}
            onClose={close}
            onDirty={setDirty}
            onCreated={(lessonId) => (lessonId ? show(lessonId) : close())}
          />
        );
      }
      const index = chapter.lessons.findIndex((lesson) => lesson.id === openId);
      if (index !== -1) {
        return (
          <LessonPanel
            key={openId}
            lesson={chapter.lessons[index]}
            index={index}
            chapter={chapter}
            uploadPercent={uploads[openId]}
            onUpload={(file) => upload(openId, file)}
            onClose={close}
            onDirty={setDirty}
          />
        );
      }
    }
    return null;
  };

  return (
    <div className="space-y-4">
      <TopBarActions>
        <Button variant="outline" className={TOP_BAR_BUTTON_CLASS} onClick={() => open(NEW_COURSE_PANEL)} aria-label="קורס חדש">
          <Plus aria-hidden="true" />
          <span>
            <span className="max-lg:hidden">קורס </span>חדש
          </span>
        </Button>
      </TopBarActions>

      {courses.length > 0 && <CourseNav courses={courses} current={slug} page="content" mayLeave={mayLeavePage} />}

      {missingTitles > 0 && (
        <AttentionNote title={missingTitles === 1 ? "פרק או שיעור אחד עדיין בלי שם" : `${missingTitles} פרקים ושיעורים עדיין בלי שם`}>
          שיעור בלי שם לא יכול להתפרסם. פותחים אותו, כותבים שם ושומרים.
        </AttentionNote>
      )}

      <ListWithPanel
        panelRef={panel}
        panel={panelContent()}
        list={
          course ? (
            <section className={LIST_CARD_CLASS} aria-label={course.titleHe}>
              <div id={courseRowId(COURSE_PANEL)} className="flex items-center gap-3.5 p-3.5 lg:p-4">
                <CourseThumb coverUrl={course.coverUrl} className="h-14 w-20 lg:h-[72px] lg:w-28" />
                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-lg font-extrabold leading-snug lg:text-xl">{course.titleHe}</h2>
                  <p className="text-sm text-muted-foreground">{courseSummary(chapters)}</p>
                </div>
                <Button
                  variant="outline"
                  className="h-11 shrink-0 rounded-xl max-lg:w-11 lg:h-10"
                  aria-label="פרטי הקורס"
                  onClick={() => open(COURSE_PANEL)}
                >
                  <Pencil aria-hidden="true" />
                  <span className="max-lg:hidden">פרטי הקורס</span>
                </Button>
              </div>
              {chapters.map((chapter, index) => (
                <ChapterSection
                  key={chapter.id}
                  chapter={chapter}
                  index={index}
                  chapters={chapters}
                  courseId={course.id}
                  unfolded={openChapters.has(chapter.id)}
                  onToggle={() => toggleChapter(chapter.id)}
                  openPanel={openId}
                  onOpen={open}
                  uploads={uploads}
                />
              ))}
              <div className="border-t border-forest/10 px-3.5 py-2">
                <Button
                  id={courseRowId(NEW_CHAPTER_PANEL)}
                  variant="ghost"
                  className="h-11 rounded-xl font-bold lg:h-10"
                  onClick={() => open(NEW_CHAPTER_PANEL)}
                >
                  <Plus aria-hidden="true" />
                  פרק חדש
                </Button>
              </div>
            </section>
          ) : (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              {courses.length > 0 ? "הקורס הזה לא נמצא. בוחרים קורס מהרשימה למעלה." : 'עדיין אין קורס. מתחילים מ"קורס חדש".'}
            </Card>
          )
        }
      />
    </div>
  );
}
