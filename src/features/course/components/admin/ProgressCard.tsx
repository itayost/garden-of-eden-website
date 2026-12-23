import Link from "next/link";
import { filterChipClass } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import type { CourseProgressReport } from "@/features/course/lib/actions/course-progress-report";
import { progressSentence } from "@/features/course/lib/lesson-views";
import { progressViewQuery, type ProgressView } from "@/features/course/lib/progress-view";

const VIEWS: readonly { view: ProgressView; label: string }[] = [
  { view: "trainees", label: "לפי מתאמן" },
  { view: "lessons", label: "לפי שיעור" },
];

/** The course's numbers in a sentence, the choice between its two lists, and the list. */
export function ProgressCard({
  report,
  courseSlug,
  view,
  children,
}: {
  report: CourseProgressReport;
  courseSlug: string;
  view: ProgressView;
  children: React.ReactNode;
}) {
  const sentence = progressSentence(report.trainees, report.lessonTotal);
  return (
    <section className={LIST_CARD_CLASS} aria-label={`התקדמות בקורס ${report.courseTitleHe}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-4">
        <p className="text-[17px] leading-normal">
          <strong>{sentence.started}</strong>, {sentence.finished}
        </p>
        <nav aria-label="אופן התצוגה" className="flex gap-1.5">
          {VIEWS.map((option) => (
            <Link
              key={option.view}
              href={`/admin/course/progress?course=${courseSlug}${progressViewQuery(option.view)}`}
              aria-current={option.view === view ? "page" : undefined}
              className={filterChipClass(option.view === view)}
            >
              {option.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </section>
  );
}
