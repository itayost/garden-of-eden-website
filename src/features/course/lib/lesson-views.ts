/**
 * Who watched which lesson, for the staff progress page. Pure: the action
 * reads the rows, these rules count them, so the per-lesson and per-trainee
 * views cannot disagree about what "started" or "finished" means.
 *
 * Finished is the trainee's own completion stamp (90% of the lesson, see
 * COMPLETION_RATIO). Started is any time played, a finished lesson included.
 */

import { groupBy } from "@/lib/utils/collections";

/** One trainee's stored progress on one lesson. */
export interface LessonProgressRow {
  readonly lessonId: string;
  readonly userId: string;
  readonly watchedSec: number;
  readonly completedAt: string | null;
  /** When the trainee last played it. */
  readonly viewedAt: string;
}

/** A published lesson, named with its chapter, in course order. */
export interface ReportLesson {
  readonly id: string;
  readonly titleHe: string;
  readonly chapterId: string;
  readonly chapterTitleHe: string;
}

export interface LessonViewer {
  readonly userId: string;
  readonly fullName: string;
  readonly finished: boolean;
}

export interface LessonViews {
  readonly lessonId: string;
  readonly titleHe: string;
  readonly chapterId: string;
  readonly chapterTitleHe: string;
  /** Trainees who played any of it, the finished ones included. */
  readonly startedCount: number;
  readonly finishedCount: number;
  /** Finished first, then the others, each group by name. */
  readonly viewers: readonly LessonViewer[];
}

export interface ChapterProgress {
  readonly chapterId: string;
  readonly titleHe: string;
  readonly doneCount: number;
  readonly lessonCount: number;
  /** The place in the chapter of the lesson left in the middle, the furthest one; null when there is none. */
  readonly startedLesson: number | null;
}

export interface TraineeCourseProgress {
  readonly userId: string;
  readonly fullName: string;
  /** Their branches' names. */
  readonly branches: readonly string[];
  /** Published lessons this trainee has finished. */
  readonly doneCount: number;
  /** Played any published lesson, by the same rule as the per-lesson view. */
  readonly hasStarted: boolean;
  /** ISO timestamp of the last time they played a published lesson, or null. */
  readonly lastViewedAt: string | null;
  /** Chapter by chapter; empty for someone who has not started. */
  readonly chapters: readonly ChapterProgress[];
}

export interface ChapterLessonViews {
  readonly chapterId: string;
  readonly titleHe: string;
  readonly lessons: readonly LessonViews[];
}

const hebrewNames = new Intl.Collator("he");

const isFinished = (row: LessonProgressRow): boolean => row.completedAt !== null;
const isStarted = (row: LessonProgressRow): boolean => isFinished(row) || row.watchedSec > 0;

/** The course's lessons by chapter order, then lesson order. */
export function courseLessonsInOrder(
  chapters: readonly { id: string; titleHe: string; orderIndex: number }[],
  lessons: readonly { id: string; chapterId: string; titleHe: string; orderIndex: number }[],
): ReportLesson[] {
  const chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));
  return lessons
    .flatMap((lesson) => {
      const chapter = chapterById.get(lesson.chapterId);
      return chapter ? [{ lesson, chapter }] : [];
    })
    .sort(
      (a, b) =>
        a.chapter.orderIndex - b.chapter.orderIndex || a.lesson.orderIndex - b.lesson.orderIndex,
    )
    .map(({ lesson, chapter }) => ({
      id: lesson.id,
      titleHe: lesson.titleHe,
      chapterId: chapter.id,
      chapterTitleHe: chapter.titleHe,
    }));
}

/**
 * Consecutive lessons of one chapter, for headings; the list arrives in course
 * order. Grouped by id, so two chapters with the same title stay apart.
 */
export function lessonsByChapter(lessons: readonly LessonViews[]): ChapterLessonViews[] {
  return lessons.reduce<ChapterLessonViews[]>((groups, lesson) => {
    const last = groups.at(-1);
    if (last && last.chapterId === lesson.chapterId) {
      return [...groups.slice(0, -1), { ...last, lessons: [...last.lessons, lesson] }];
    }
    return [...groups, { chapterId: lesson.chapterId, titleHe: lesson.chapterTitleHe, lessons: [lesson] }];
  }, []);
}

function byFinishedThenName(a: LessonViewer, b: LessonViewer): number {
  if (a.finished !== b.finished) return a.finished ? -1 : 1;
  return hebrewNames.compare(a.fullName, b.fullName);
}

/**
 * Per lesson, who started and who finished it. Only trainees in `names` count:
 * the caller passes the trainees it may see, which leaves out staff and other
 * branches.
 */
export function tallyLessonViews(
  lessons: readonly ReportLesson[],
  rows: readonly LessonProgressRow[],
  names: ReadonlyMap<string, string>,
): LessonViews[] {
  const viewersByLesson = new Map<string, LessonViewer[]>();
  for (const row of rows) {
    const fullName = names.get(row.userId);
    if (fullName === undefined || !isStarted(row)) continue;
    const viewer = { userId: row.userId, fullName, finished: isFinished(row) };
    viewersByLesson.set(row.lessonId, [...(viewersByLesson.get(row.lessonId) ?? []), viewer]);
  }

  return lessons.map((lesson) => {
    const viewers = [...(viewersByLesson.get(lesson.id) ?? [])].sort(byFinishedThenName);
    return {
      lessonId: lesson.id,
      titleHe: lesson.titleHe,
      chapterId: lesson.chapterId,
      chapterTitleHe: lesson.chapterTitleHe,
      startedCount: viewers.length,
      finishedCount: viewers.filter((viewer) => viewer.finished).length,
      viewers,
    };
  });
}

/** One trainee's chapters, from their played rows by lesson id. */
function chapterProgress(
  lessons: readonly ReportLesson[],
  rowByLesson: ReadonlyMap<string, LessonProgressRow>,
): ChapterProgress[] {
  return [...groupBy(lessons, (lesson) => lesson.chapterId).values()].map((chapter) => {
    const rows = chapter.map((lesson) => rowByLesson.get(lesson.id));
    const started = rows.findLastIndex((row) => row !== undefined && !isFinished(row));
    return {
      chapterId: chapter[0].chapterId,
      titleHe: chapter[0].chapterTitleHe,
      doneCount: rows.filter((row) => row !== undefined && isFinished(row)).length,
      lessonCount: chapter.length,
      startedLesson: started === -1 ? null : started + 1,
    };
  });
}

/**
 * Per trainee, the published lessons finished, whether they played any, when
 * they last did, and each chapter; who finished most comes first, then by
 * name. A lesson no longer published does not count, so nobody shows "12 of 11".
 */
export function tallyTraineeProgress(
  trainees: readonly { userId: string; fullName: string; branches: readonly string[] }[],
  lessons: readonly ReportLesson[],
  rows: readonly LessonProgressRow[],
): TraineeCourseProgress[] {
  const published = new Set(lessons.map((lesson) => lesson.id));
  const played = groupBy(
    rows.filter((row) => published.has(row.lessonId) && isStarted(row)),
    (row) => row.userId,
  );

  return trainees
    .map((trainee) => {
      const own = played.get(trainee.userId) ?? [];
      return {
        ...trainee,
        doneCount: own.filter(isFinished).length,
        hasStarted: own.length > 0,
        lastViewedAt: own.reduce<string | null>(
          (last, row) => (last === null || row.viewedAt > last ? row.viewedAt : last),
          null,
        ),
        chapters:
          own.length === 0 ? [] : chapterProgress(lessons, new Map(own.map((row) => [row.lessonId, row]))),
      };
    })
    .sort((a, b) => b.doneCount - a.doneCount || hebrewNames.compare(a.fullName, b.fullName));
}

/** "4 מ-4", or with the lesson they stopped in: "0 מ-3, התחיל את שיעור 1". */
export function chapterProgressLabel(chapter: ChapterProgress): string {
  const done = `${chapter.doneCount} מ-${chapter.lessonCount}`;
  return chapter.startedLesson === null ? done : `${done}, באמצע שיעור ${chapter.startedLesson}`;
}

/** The course's numbers in one sentence, in two parts so the first can stand out. */
export function progressSentence(
  trainees: readonly TraineeCourseProgress[],
  lessonTotal: number,
): { started: string; finished: string } {
  const started = trainees.filter((trainee) => trainee.hasStarted).length;
  const finished = lessonTotal === 0 ? 0 : trainees.filter((trainee) => trainee.doneCount >= lessonTotal).length;
  const lessons = lessonTotal === 1 ? "את השיעור היחיד" : `את כל ${lessonTotal} השיעורים`;
  return {
    started: `${started} מ-${trainees.length} מתאמנים התחילו`,
    finished: lessonTotal === 0 ? "עוד אין בקורס שיעורים מפורסמים" : `${finished} סיימו ${lessons}`,
  };
}
