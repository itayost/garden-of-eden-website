import { notFound } from "next/navigation";
import { loadCourseForViewer } from "@/features/course/lib/load-course";
import { CourseNotice } from "../CourseNotice";
import { CourseLockedNotice } from "./CourseLockedNotice";
import {
  countCourseProgress,
  findResumePoint,
} from "@/features/course/lib/progress-utils";
import { CourseCover } from "./CourseCover";
import { CourseProgressRing } from "./CourseProgressRing";
import { ResumeCard } from "./ResumeCard";
import { ChapterList } from "./ChapterList";

interface CourseHomePageProps {
  /** Which course; pages never rely on "the first published one". */
  slug: string;
  /** Route the course's lesson pages hang off. */
  basePath: string;
}

/** A course's home: cover, resume, progress and chapters. */
export async function CourseHomePage({ slug, basePath }: CourseHomePageProps) {
  const { course, progress, canOpen, askParent } = await loadCourseForViewer(slug);

  // An unknown, deleted or unpublished course is not there for a trainee.
  if (!course) notFound();

  if (!canOpen) {
    return (
      <CourseLockedNotice course={course} askParent={askParent} />
    );
  }

  const chapters = course.chapters.filter(
    (chapter) => chapter.lessons.length > 0
  );
  const counts = countCourseProgress(chapters, progress);
  const resume = findResumePoint(chapters, progress);

  return (
    <div>
      <CourseCover
        titleHe={course.titleHe}
        descriptionHe={course.descriptionHe}
        coverUrl={course.coverUrl}
        chapters={chapters}
      />

      {chapters.length === 0 ? (
        <CourseNotice message="עוד לא פורסמו שיעורים בקורס." />
      ) : (
        <div className="space-y-3">
          {resume && <ResumeCard point={resume} basePath={basePath} />}

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-card p-4 text-forest">
            <div>
              <p className="font-bold">ההתקדמות שלך</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {counts.done} מתוך {counts.total} שיעורים
              </p>
            </div>
            <CourseProgressRing done={counts.done} total={counts.total} />
          </div>

          <section aria-labelledby="chapters-heading" className="space-y-3">
            <h2 id="chapters-heading" className="pt-2 text-[13px] font-bold text-muted-foreground">
              פרקים
            </h2>
            <ChapterList chapters={chapters} progress={progress} basePath={basePath} />
          </section>
        </div>
      )}
    </div>
  );
}
