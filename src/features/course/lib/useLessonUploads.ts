"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { setLessonVideo } from "./actions/admin-course";
import { isTooLargeError, readDuration, uploadResumable } from "./lesson-upload";
import { MAX_LESSON_VIDEO_BYTES, cmsVideoPath } from "./playback-config";

/** Uploads by lesson id, each with its percent. */
export type LessonUploads = Readonly<Record<string, number>>;

/** Why this file cannot be a lesson's video, before anything is sent. */
function fileProblem(file: File): string | null {
  if (file.type !== "video/mp4") return "אפשר להעלות קובץ MP4 בלבד";
  // Said here in words that can be acted on, rather than an opaque storage
  // error after a long upload.
  if (file.size > MAX_LESSON_VIDEO_BYTES) {
    return `הקובץ גדול מדי (${(file.size / 1024 ** 2).toFixed(0)} MB). המקסימום הוא 2 GB.`;
  }
  return null;
}

/**
 * Lesson videos on their way up, straight from the browser to the private
 * bucket: Next's body limit rules out a server action at this size, and the
 * bucket's admin policy lets the browser write. Held by the screen and not by
 * the open lesson, so another lesson can be opened while one uploads.
 */
export function useLessonUploads() {
  const router = useRouter();
  const [uploads, setUploads] = useState<LessonUploads>({});

  const setPercent = (lessonId: string, percent: number) => setUploads((now) => ({ ...now, [lessonId]: percent }));

  /** Sends the file and stores its key; returns what went wrong, or null. */
  const send = async (lessonId: string, file: File): Promise<string | null> => {
    const durationSec = await readDuration(file).catch(() => null);
    if (durationSec === null) return "לא הצלחנו לקרוא את הקובץ. ודאו שזה MP4 תקין.";
    if (!Number.isFinite(durationSec) || durationSec < 1) return "לא הצלחנו לקרוא את אורך הסרטון";

    const { data } = await createClient().auth.getSession();
    if (!data.session) return "פג תוקף ההתחברות, התחברו מחדש";

    const path = cmsVideoPath(lessonId);
    try {
      await uploadResumable(file, path, (percent) => setPercent(lessonId, percent));
    } catch (error) {
      console.error("lesson video upload failed:", error);
      return isTooLargeError(error)
        ? "הקובץ חורג ממגבלת האחסון של השרת"
        : "ההעלאה נכשלה, נסו שוב. ההעלאה תמשיך מהמקום שבו נעצרה.";
    }

    const saved = await setLessonVideo(lessonId, path, durationSec);
    return "error" in saved ? saved.error : null;
  };

  const upload = async (lessonId: string, file: File) => {
    const refused = fileProblem(file);
    if (refused) {
      toast.error(refused);
      return;
    }
    setPercent(lessonId, 0);
    try {
      const problem = await send(lessonId, file);
      if (problem) {
        toast.error(problem);
        return;
      }
      toast.success("הווידאו הועלה");
      router.refresh();
    } finally {
      setUploads((now) => Object.fromEntries(Object.entries(now).filter(([id]) => id !== lessonId)));
    }
  };

  return { uploads, upload };
}
