import type { ReactNode } from "react";
import { formatDuration } from "@/features/course/lib/progress-utils";
import type { CourseChapterWithLessons } from "@/features/course/lib/types";

interface CourseCoverProps {
  titleHe: string;
  descriptionHe: string | null;
  /** Cover image shown above the title; none leaves the card text only. */
  coverUrl?: string | null;
  /** Shows the chapters, lessons and watch time line; a locked course has none. */
  chapters?: CourseChapterWithLessons[];
  /** Under the description, in place of the stats line (the locked course's notice). */
  children?: ReactNode;
}

/**
 * Course hero: a white card of the trainee area, the cover image on top, then
 * the title in the page title's size and the course's numbers.
 */
export function CourseCover({
  titleHe,
  descriptionHe,
  coverUrl,
  chapters,
  children,
}: CourseCoverProps) {
  const lessonCount = chapters?.reduce((n, c) => n + c.lessons.length, 0) ?? 0;
  const totalSeconds =
    chapters?.reduce(
      (sum, chapter) =>
        sum + chapter.lessons.reduce((n, lesson) => n + lesson.durationSec, 0),
      0
    ) ?? 0;

  return (
    <div className="mb-3 overflow-hidden rounded-2xl border border-forest/10 bg-card text-forest">
      {coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverUrl}
          alt=""
          aria-hidden="true"
          className="aspect-[16/7] w-full object-cover"
        />
      )}

      <div className="space-y-2 p-4 sm:p-6">
        <h1 className="text-[28px] font-extrabold leading-tight">{titleHe}</h1>

        {descriptionHe && (
          <p className="max-w-prose text-sm text-muted-foreground">
            {descriptionHe}
          </p>
        )}

        {chapters && (
          <p className="text-sm text-muted-foreground tabular-nums">
            {chapters.length} פרקים · {lessonCount} שיעורים ·{" "}
            {formatDuration(totalSeconds)} זמן צפייה
          </p>
        )}

        {children}
      </div>
    </div>
  );
}
