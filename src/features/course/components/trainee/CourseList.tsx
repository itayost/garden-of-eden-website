import Link from "next/link";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/dashboard/home-card";
import { courseHref } from "@/features/course/lib/course-slugs";
import { COURSE_ACCESS_DENIED } from "@/features/course/lib/course-access-rule";
import type { CourseCard } from "@/features/course/lib/course-card";

interface CourseListProps {
  courses: CourseCard[];
}

export function CourseList({ courses }: CourseListProps) {
  return (
    <div className="space-y-3">
      <PageHeader title="קורסים" />
      {courses.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-forest/15 p-6 text-center text-sm text-muted-foreground">
          עוד אין קורסים. נעדכן כשיעלה קורס חדש.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {courses.map((course) => (
            <li key={course.slug}>
              <CourseCardLink course={course} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CourseCardLink({ course }: { course: CourseCard }) {
  const pct = course.total ? Math.round((course.done / course.total) * 100) : 0;
  return (
    <Link
      href={courseHref(course.slug)}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-forest/10 bg-card text-forest transition-colors hover:border-forest/25",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      )}
    >
      {course.coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={course.coverUrl}
          alt=""
          aria-hidden="true"
          className="aspect-[16/7] w-full object-cover"
        />
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="text-base font-bold leading-snug">{course.titleHe}</h2>
        {course.descriptionHe && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {course.descriptionHe}
          </p>
        )}
        <div className="mt-auto flex items-center gap-2 pt-1">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-chip" aria-hidden="true">
            <div className="h-full rounded-full bg-forest" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-muted-foreground tabular-nums">
            {course.done} מתוך {course.total} שיעורים
          </p>
        </div>
        {!course.canOpen && (
          <p className="flex items-center gap-2 text-sm font-medium">
            <Lock className="size-4 shrink-0" aria-hidden="true" />
            {COURSE_ACCESS_DENIED}
          </p>
        )}
      </div>
    </Link>
  );
}
