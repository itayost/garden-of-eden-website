import { describe, expect, test } from "vitest";
import {
  courseSummary,
  missingTitleCount,
  publishedLabel,
  publishedLessonCount,
  publishLessonProblem,
} from "../course-outline";

const lesson = (isPublished: boolean, needsTitle = false) => ({ isPublished, needsTitle });

describe("publishedLabel", () => {
  test("names the part that is out", () => {
    expect(publishedLabel([lesson(true), lesson(false)])).toBe("1 מ-2 שיעורים מפורסמים");
  });
  test("all, none and nothing, in words", () => {
    expect(publishedLabel([lesson(true), lesson(true)])).toBe("2 שיעורים, כולם מפורסמים");
    expect(publishedLabel([lesson(true)])).toBe("שיעור אחד, מפורסם");
    expect(publishedLabel([lesson(false), lesson(false)])).toBe("2 שיעורים, עוד לא פורסמו");
    expect(publishedLabel([])).toBe("אין שיעורים");
  });
});

describe("the course's counts", () => {
  const chapters = [
    { needsTitle: true, lessons: [lesson(true), lesson(false, true)] },
    { needsTitle: false, lessons: [lesson(true)] },
  ];
  test("the summary covers every chapter", () => {
    expect(courseSummary(chapters)).toBe("2 פרקים · 2 מ-3 שיעורים מפורסמים");
    expect(courseSummary([])).toBe("אין פרקים עדיין");
    expect(publishedLessonCount(chapters)).toBe(2);
  });
  test("missing names count chapters and lessons", () => {
    expect(missingTitleCount(chapters)).toBe(2);
  });
});

describe("publishLessonProblem", () => {
  test("needs a video, then a name", () => {
    expect(publishLessonProblem({ titleHe: "", hasVideo: false })).toContain("וידאו");
    expect(publishLessonProblem({ titleHe: "  ", hasVideo: true })).toContain("שם");
    expect(publishLessonProblem({ titleHe: "סריקה", hasVideo: true })).toBeNull();
  });
});
