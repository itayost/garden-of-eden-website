"use client";

import Link from "next/link";
import { FILTER_CHIP_ROW_CLASS, filterChipClass } from "@/components/admin/lists/FilterChips";
import { LinkTabs } from "@/components/admin/lists/LinkTabs";
import type { CourseOption } from "@/features/course/lib/actions/admin-course";

const COURSE_PATH = "/admin/course";
const PROGRESS_PATH = `${COURSE_PATH}/progress`;

interface CourseNavProps {
  courses: readonly CourseOption[];
  /** The open course's slug. */
  current: string;
  page: "content" | "progress";
  /** More of the query to keep across courses, starting with "&". */
  query?: string;
  /** Asked before the page is left; false keeps it. */
  mayLeave?: () => boolean;
}

/** Which course, and its two pages: the content and how the trainees are doing. */
export function CourseNav({ courses, current, page, query = "", mayLeave }: CourseNavProps) {
  const path = page === "content" ? COURSE_PATH : PROGRESS_PATH;
  const content = `${COURSE_PATH}?course=${current}`;
  const progress = `${PROGRESS_PATH}?course=${current}`;
  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="בחירת קורס" className={FILTER_CHIP_ROW_CLASS}>
        {courses.map((course) => (
          <Link
            key={course.slug}
            href={`${path}?course=${course.slug}${query}`}
            aria-current={course.slug === current ? "page" : undefined}
            onClick={(event) => {
              if (mayLeave && !mayLeave()) event.preventDefault();
            }}
            className={filterChipClass(course.slug === current)}
          >
            {course.isPublished ? course.titleHe : `${course.titleHe} · טיוטה`}
          </Link>
        ))}
      </nav>
      <LinkTabs
        label="עמודי הקורס"
        tabs={[
          { href: content, label: "תוכן" },
          { href: progress, label: "התקדמות" },
        ]}
        active={page === "content" ? content : progress}
        mayLeave={mayLeave}
        className="shrink-0"
      />
    </div>
  );
}
