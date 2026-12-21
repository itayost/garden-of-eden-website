import Link from "next/link";
import { Award, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { formatDuration } from "@/features/course/lib/progress-utils";
import type { CourseChapterWithLessons } from "@/features/course/lib/types";

interface ChapterCompleteCardProps {
  chapter: CourseChapterWithLessons;
  /** The chapter to offer next, or null when this was the last one. */
  nextChapter: CourseChapterWithLessons | null;
  nextChapterHref: string | null;
}

/**
 * Shown once every lesson in the chapter is done. Worth designing as a moment
 * rather than a toast — and it hands the trainee somewhere to go next instead of
 * dead-ending.
 */
export function ChapterCompleteCard({
  chapter,
  nextChapter,
  nextChapterHref,
}: ChapterCompleteCardProps) {
  const seconds = chapter.lessons.reduce((n, l) => n + l.durationSec, 0);

  return (
    <div className="rounded-2xl border border-done-ink/15 bg-done p-5 text-center text-done-ink">
      <div>
        <span
          className="mx-auto grid size-14 place-items-center rounded-2xl bg-white/70"
          aria-hidden="true"
        >
          <Award className="h-7 w-7" />
        </span>

        <p className="mt-3 text-lg font-extrabold">כל הכבוד!</p>
        <p className="mt-1 text-xs text-done-ink/80">
          סיימת את {chapter.titleHe}
        </p>

        {/* dt precedes dd so the term/definition pairing survives a screen
            reader; flex-col-reverse puts the number on top visually. */}
        <dl className="mt-4 grid grid-cols-2 gap-3 text-center">
          <div className="flex flex-col-reverse">
            <dt className="text-[11px] text-done-ink/80">שיעורים</dt>
            <dd className="text-xl font-extrabold tabular-nums">
              {chapter.lessons.length}
            </dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-[11px] text-done-ink/80">זמן צפייה</dt>
            <dd className="text-xl font-extrabold tabular-nums">
              {formatDuration(seconds)}
            </dd>
          </div>
        </dl>

        {nextChapter && nextChapterHref && (
          <Link
            href={nextChapterHref}
            className={cn(buttonVariants({ variant: "brand", size: "tap" }), "mt-4 w-full")}
          >
            המשך ל{nextChapter.titleHe}
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
