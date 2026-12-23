"use client";

import { useRef, useState, useTransition } from "react";
import { Loader2, Play, Upload, VideoOff } from "lucide-react";
import { toast } from "sonner";
import { BrandProgress } from "@/components/ui/brand-progress";
import { Button } from "@/components/ui/button";
import type { AdminCourseLesson } from "@/features/course/lib/actions/admin-course";
import { getLessonPlaybackUrl } from "@/features/course/lib/actions/course-playback";
import { formatDuration } from "@/features/course/lib/progress-utils";

interface LessonVideoProps {
  lesson: AdminCourseLesson;
  /** Undefined while nothing uploads. */
  uploadPercent: number | undefined;
  onUpload: (file: File) => void;
}

/** The open lesson's video: watch it, replace it, or upload the missing one. */
export function LessonVideo({ lesson, uploadPercent, onUpload }: LessonVideoProps) {
  const input = useRef<HTMLInputElement>(null);
  const hasVideo = lesson.videoPath !== null;
  const pick = () => input.current?.click();

  return (
    <div className="space-y-3">
      <input
        ref={input}
        type="file"
        accept="video/mp4"
        className="hidden"
        aria-label="בחירת וידאו לשיעור"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Cleared so picking the same file again still counts.
          event.target.value = "";
          if (file) onUpload(file);
        }}
      />

      {uploadPercent !== undefined ? (
        <div className="space-y-2 rounded-xl border border-forest/10 p-3.5">
          <div className="flex justify-between text-sm">
            <span>מעלה וידאו</span>
            <strong className="tabular-nums">{uploadPercent}%</strong>
          </div>
          <BrandProgress value={uploadPercent} max={100} size="sm" label="העלאת הווידאו" />
          <p className="text-[13px] text-muted-foreground">אל תסגרו את הדף עד שההעלאה תסתיים.</p>
        </div>
      ) : hasVideo ? (
        <>
          {/* Another video, another player. */}
          <Preview key={`${lesson.videoPath}-${lesson.durationSec}`} lesson={lesson} />
          <Button variant="outline" size="tap" className="w-full" onClick={pick}>
            <Upload aria-hidden="true" />
            החלפת הווידאו
          </Button>
        </>
      ) : (
        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-forest/10 bg-chip px-4 py-6 text-center text-sm">
          <VideoOff className="size-6" aria-hidden="true" />
          אין וידאו, ולכן המתאמנים לא רואים את השיעור
          <Button variant="brand" size="tap" onClick={pick}>
            <Upload aria-hidden="true" />
            העלאת וידאו
          </Button>
        </div>
      )}
    </div>
  );
}

/** A still with a play button; the signed address is asked for only on play. */
function Preview({ lesson }: { lesson: AdminCourseLesson }) {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, start] = useTransition();

  const play = () =>
    start(async () => {
      const result = await getLessonPlaybackUrl(lesson.id);
      if (result.url) setSrc(result.url);
      else toast.error(result.error ?? "לא ניתן לנגן את השיעור כרגע");
    });

  if (src) {
    return <video src={src} controls autoPlay playsInline className="aspect-video w-full rounded-xl bg-black" onError={() => setSrc(null)} />;
  }
  return (
    <button
      type="button"
      onClick={play}
      disabled={loading}
      aria-label={`צפייה בשיעור ${lesson.titleHe}`}
      className="relative grid aspect-video w-full place-items-center rounded-xl bg-forest text-brand-lime outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {loading ? <Loader2 className="size-8 animate-spin" aria-hidden="true" /> : <Play className="size-8" aria-hidden="true" />}
      <span className="absolute bottom-2.5 start-2.5 rounded-lg bg-black/60 px-2 py-0.5 text-[13px] tabular-nums text-white">
        {formatDuration(lesson.durationSec)}
      </span>
    </button>
  );
}
