/**
 * What the staff course screen says about a course, a chapter and a lesson.
 * Pure: the screen only draws it.
 */

interface OutlineLesson {
  readonly needsTitle: boolean;
  readonly isPublished: boolean;
}

interface OutlineChapter<L extends OutlineLesson = OutlineLesson> {
  readonly needsTitle: boolean;
  readonly lessons: readonly L[];
}

/** "3 מ-4 שיעורים מפורסמים", or in words when all or none of them are. */
export function publishedLabel(lessons: readonly OutlineLesson[]): string {
  const published = lessons.filter((lesson) => lesson.isPublished).length;
  if (lessons.length === 0) return "אין שיעורים";
  if (published === 0) return lessons.length === 1 ? "שיעור אחד, עוד לא פורסם" : `${lessons.length} שיעורים, עוד לא פורסמו`;
  if (published < lessons.length) return `${published} מ-${lessons.length} שיעורים מפורסמים`;
  return lessons.length === 1 ? "שיעור אחד, מפורסם" : `${lessons.length} שיעורים, כולם מפורסמים`;
}

/** The course's line: how many chapters, and how many of its lessons are out. */
export function courseSummary(chapters: readonly OutlineChapter[]): string {
  if (chapters.length === 0) return "אין פרקים עדיין";
  const count = chapters.length === 1 ? "פרק אחד" : `${chapters.length} פרקים`;
  return `${count} · ${publishedLabel(chapters.flatMap((chapter) => chapter.lessons))}`;
}

export const publishedLessonCount = (chapters: readonly OutlineChapter[]): number =>
  chapters.flatMap((chapter) => chapter.lessons).filter((lesson) => lesson.isPublished).length;

/** Chapters and lessons still carrying a made-up name. */
export const missingTitleCount = (chapters: readonly OutlineChapter[]): number =>
  chapters.filter((chapter) => chapter.needsTitle).length +
  chapters.flatMap((chapter) => chapter.lessons).filter((lesson) => lesson.needsTitle).length;

/** Why a lesson cannot be published yet, given the name typed so far; null when it can. */
export function publishLessonProblem(lesson: { titleHe: string; hasVideo: boolean }): string | null {
  if (!lesson.hasVideo) return "אין וידאו, ולכן אי אפשר לפרסם";
  if (lesson.titleHe.trim() === "") return "צריך לתת לשיעור שם לפני הפרסום";
  return null;
}
