import type { Metadata } from "next";
import { CourseProgressExportButton } from "@/components/admin/exports/CourseProgressExportButton";
import { Card } from "@/components/ui/card";
import { listCourses } from "@/features/course/lib/actions/admin-course";
import { getCourseProgressReport } from "@/features/course/lib/actions/course-progress-report";
import { DIGITAL_COURSE_SLUG } from "@/features/course/lib/course-slugs";
import { progressViewFrom, progressViewQuery } from "@/features/course/lib/progress-view";
import { CourseNav } from "@/features/course/components/admin/CourseNav";
import { LessonProgressList } from "@/features/course/components/admin/LessonProgressList";
import { ProgressCard } from "@/features/course/components/admin/ProgressCard";
import { TraineeProgress } from "@/features/course/components/admin/TraineeProgress";

export const metadata: Metadata = {
  title: "התקדמות בקורס | Garden of Eden",
};

export const dynamic = "force-dynamic";

interface CourseProgressPageProps {
  searchParams: Promise<{ course?: string; view?: string }>;
}

export default async function CourseProgressPage({ searchParams }: CourseProgressPageProps) {
  const params = await searchParams;
  const slug = params.course ?? DIGITAL_COURSE_SLUG;
  const view = progressViewFrom(params.view);
  const [report, courses] = await Promise.all([getCourseProgressReport(slug), listCourses()]);

  return (
    <div className="space-y-4">
      <h1 className="sr-only">התקדמות בקורס</h1>
      <CourseNav courses={courses} current={slug} page="progress" query={progressViewQuery(view)} />
      {report === null ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">אין קורס להצגה, או שאין לך הרשאה.</Card>
      ) : (
        <>
          {view === "lessons" ? (
            <ProgressCard report={report} courseSlug={slug} view={view}>
              <LessonProgressList lessons={report.lessons} />
            </ProgressCard>
          ) : (
            <TraineeProgress key={slug} report={report} courseSlug={slug} />
          )}
          <CourseProgressExportButton trainees={report.trainees} lessonTotal={report.lessonTotal} />
        </>
      )}
    </div>
  );
}
