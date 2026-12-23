import type { Metadata } from "next";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { listCourseAdminTree, listCourses } from "@/features/course/lib/actions/admin-course";
import { DIGITAL_COURSE_SLUG } from "@/features/course/lib/course-slugs";
import { CourseNav } from "@/features/course/components/admin/CourseNav";
import { CourseScreen } from "@/features/course/components/admin/CourseScreen";
import { CourseSweepNotice } from "@/features/course/components/admin/CourseSweepNotice";
import { Card } from "@/components/ui/card";
import { getCourseSweepSpan } from "@/features/course/lib/course-access-context";
import { courseSweepNotice } from "@/lib/course-access/status";
import { israelDateStr } from "@/lib/utils/israel-time";

export const metadata: Metadata = {
  title: "קורסים | Garden of Eden",
};

export const dynamic = "force-dynamic";

interface AdminCoursePageProps {
  searchParams: Promise<{ course?: string }>;
}

export default async function AdminCoursePage({ searchParams }: AdminCoursePageProps) {
  const slug = (await searchParams).course ?? DIGITAL_COURSE_SLUG;
  // Trainers reach /admin/* too, and may read the progress but not edit the
  // content, so they are not shown the admins' "no course yet".
  const { profile } = await verifyAdminOrTrainer();
  const isAdmin = profile?.role === "admin";
  const [course, courses, sweepSpan] = await Promise.all([
    isAdmin ? listCourseAdminTree(slug) : Promise.resolve(null),
    listCourses(),
    isAdmin ? getCourseSweepSpan() : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="sr-only">קורסים</h1>
      {isAdmin ? (
        <>
          <CourseSweepNotice notice={courseSweepNotice(sweepSpan, israelDateStr(new Date()))} />
          <CourseScreen key={course?.id ?? "none"} course={course} slug={slug} courses={courses} />
        </>
      ) : (
        <>
          <CourseNav courses={courses} current={slug} page="content" />
          <Card className="p-8 text-center text-sm text-muted-foreground">
            עריכת התוכן פתוחה למנהלים בלבד. אפשר לראות איך המתאמנים מתקדמים בלשונית &quot;התקדמות&quot;.
          </Card>
        </>
      )}
    </div>
  );
}
