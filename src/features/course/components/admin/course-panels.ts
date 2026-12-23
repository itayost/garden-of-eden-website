/**
 * What can be open beside the course: a lesson by its own id, and these. The
 * id also names the row to come back to on a phone.
 */
export const COURSE_PANEL = "course";
export const NEW_COURSE_PANEL = "new-course";
export const NEW_CHAPTER_PANEL = "new-chapter";
export const chapterPanel = (chapterId: string) => `chapter:${chapterId}`;
export const newLessonPanel = (chapterId: string) => `new-lesson:${chapterId}`;

/** DOM id of the row an open panel belongs to. */
export const courseRowId = (panel: string) => `course-row-${panel}`;
