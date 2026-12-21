import Link from "next/link";
import { Check, Circle, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatDuration,
  isLessonDone,
} from "@/features/course/lib/progress-utils";
import type {
  CourseChapterWithLessons,
  LessonProgressMap,
} from "@/features/course/lib/types";

interface LessonPlaylistProps {
  chapter: CourseChapterWithLessons;
  currentLessonId: string;
  progress: LessonProgressMap;
  /** Route the course's lesson pages hang off. */
  basePath: string;
}

/**
 * The chapter's lessons, listed under the player so moving between them never
 * costs a trip back to the course home.
 */
export function LessonPlaylist({
  chapter,
  currentLessonId,
  progress,
  basePath,
}: LessonPlaylistProps) {
  return (
    <section aria-labelledby="playlist-heading" className="space-y-2">
      <h2
        id="playlist-heading"
        className="text-[13px] font-bold text-muted-foreground"
      >
        שיעורי הפרק
      </h2>

      <ul className="rounded-2xl border border-forest/10 bg-card p-1.5 text-forest">
        {chapter.lessons.map((lesson, index) => {
          const current = lesson.id === currentLessonId;
          const done = isLessonDone(lesson.id, progress);

          return (
            <li key={lesson.id}>
              <Link
                href={`${basePath}/${chapter.slug}/${lesson.slug}`}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors",
                  current ? "bg-chip font-bold" : "hover:bg-forest/5"
                )}
              >
                {current ? (
                  <Play
                    className="h-3.5 w-3.5 shrink-0 fill-current text-forest"
                    aria-label="מנגן כעת"
                  />
                ) : done ? (
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-done-ink"
                    aria-label="הושלם"
                  />
                ) : (
                  <Circle
                    className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}

                <span
                  className="w-7 shrink-0 text-xs text-muted-foreground tabular-nums"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>

                <span className="min-w-0 flex-1 truncate">
                  {lesson.titleHe}
                </span>

                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatDuration(lesson.durationSec)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
