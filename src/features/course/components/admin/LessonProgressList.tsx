import { ChevronDown } from "lucide-react";
import { LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { lessonsByChapter, type LessonViews } from "@/features/course/lib/lesson-views";
import { cn } from "@/lib/utils";

/**
 * Per lesson: how many trainees finished it, how many stopped in the middle,
 * and their names. Each lesson opens on its own (details/summary), so it needs
 * no client code.
 */
export function LessonProgressList({ lessons }: { lessons: readonly LessonViews[] }) {
  if (lessons.length === 0) return <p className={LIST_EMPTY_CLASS}>אין בקורס הזה שיעורים מפורסמים.</p>;
  return (
    <>
      {lessonsByChapter(lessons).map((chapter) => (
        <section key={chapter.chapterId} className="border-t border-forest/10">
          <h3 className="px-4 pb-1.5 pt-4 text-[13px] font-semibold text-muted-foreground">{chapter.titleHe}</h3>
          <ol className="divide-y divide-forest/10">
            {chapter.lessons.map((lesson, index) => (
              <li key={lesson.lessonId}>
                <LessonRow lesson={lesson} number={index + 1} />
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="border-t border-forest/10 px-4 py-3 text-[13px] text-muted-foreground">
        סיימו: מי שצפה בלפחות 90% מהשיעור. באמצע: מי שהתחיל ועוד לא הגיע לשם.
      </p>
    </>
  );
}

function LessonRow({ lesson, number }: { lesson: LessonViews; number: number }) {
  const halfway = lesson.startedCount - lesson.finishedCount;
  return (
    <details className="group">
      <summary className="flex min-h-[60px] cursor-pointer list-none items-center gap-3 px-4 py-2 leading-snug outline-none hover:bg-chip/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <span className="w-5 shrink-0 text-sm tabular-nums text-muted-foreground">{number}</span>
        <span className="min-w-0 flex-1">
          <span className="block break-words font-semibold">{lesson.titleHe}</span>
          <span className="block text-[13px] text-muted-foreground">
            {lesson.startedCount === 0 ? "אף אחד לא צפה" : `${lesson.finishedCount} סיימו · ${halfway} באמצע`}
          </span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      {lesson.viewers.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 px-4 pb-4 ps-12">
          {lesson.viewers.map((viewer) => (
            <li
              key={viewer.userId}
              className={cn("rounded-full px-2.5 py-1 text-[13px]", viewer.finished ? "bg-chip" : "text-muted-foreground ring-1 ring-inset ring-forest/15")}
            >
              {viewer.fullName}
              {!viewer.finished && " · באמצע"}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
