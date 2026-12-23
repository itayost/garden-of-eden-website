"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { RowMenu } from "@/components/admin/lists/RowMenu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useServerAct } from "@/hooks/useServerAct";
import { deleteVideoAction, reorderVideosAction } from "@/lib/actions/admin-videos";
import { cn } from "@/lib/utils";
import { moveOne } from "@/lib/utils/collections";
import { minutesText, videosText, type VideoDay } from "@/lib/videos/video-days";
import type { WorkoutVideo } from "@/types/database";
import { VideoThumb } from "./VideoThumb";

/** A row's DOM id, for the way back from the form on a phone. */
export const videoRowId = (id: string) => `video-${id}`;

interface DaySectionProps {
  entry: VideoDay<WorkoutVideo>;
  /** False while only part of the day is shown. */
  movable: boolean;
  openId: string | null;
  onOpen: (id: string) => void;
  onDeleted: (id: string) => void;
}

/** One training day: its topic, and its videos in the order trainees see them. */
export function DaySection({ entry, movable, openId, onOpen, onDeleted }: DaySectionProps) {
  const router = useRouter();
  const headId = useId();
  const { busy, run } = useServerAct();
  const [deleting, setDeleting] = useState<WorkoutVideo | null>(null);
  const { day, topic, videos } = entry;

  const move = (index: number, step: -1 | 1) =>
    run(() => reorderVideosAction(day, moveOne(videos, index, step).map((video) => video.id)));

  return (
    <section aria-labelledby={headId} className="border-t border-forest/10 first:border-t-0">
      <h2 id={headId} className="flex min-h-[52px] flex-wrap items-center gap-x-2 px-4 py-2.5 font-bold leading-snug">
        יום {day}: {topic}
        <span className="text-[13px] font-medium text-muted-foreground">{videosText(videos.length)}</span>
      </h2>
      <ul className="divide-y divide-forest/10 border-t border-forest/10">
        {videos.map((video, index) => {
          const first = index === 0;
          const last = index === videos.length - 1;
          return (
            <li
              key={video.id}
              id={videoRowId(video.id)}
              className={cn("flex items-center gap-1 pe-2 transition-colors", video.id === openId ? "bg-chip" : "hover:bg-chip/40")}
            >
              <button
                type="button"
                onClick={() => onOpen(video.id)}
                aria-label={`עריכת ${video.title}`}
                className="flex min-h-[68px] min-w-0 flex-1 items-center gap-3 py-2 ps-4 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <VideoThumb url={video.youtube_url} className="w-20 rounded-lg lg:w-[88px]" />
                <span className="min-w-0">
                  <span className="block break-words font-semibold">{video.title}</span>
                  <span className="block text-[13px] text-muted-foreground">
                    {minutesText(video.duration_minutes)}
                    {video.day_topic !== topic && ` · ${video.day_topic}`}
                  </span>
                </span>
              </button>
              <span className="hidden shrink-0 items-center gap-0.5 lg:flex">
                {movable && (
                  <MoveButtons name={video.title} first={first} last={last} busy={busy} onMove={(step) => move(index, step)} />
                )}
                <Button type="button" variant="ghost" size="icon" onClick={() => setDeleting(video)} aria-label={`מחיקת ${video.title}`}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </span>
              <RowMenu label={`פעולות על ${video.title}`} disabled={busy}>
                {movable && (
                  <>
                    <DropdownMenuItem disabled={first} onSelect={() => move(index, -1)}>
                      <ArrowUp aria-hidden="true" />
                      העברה למעלה
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={last} onSelect={() => move(index, 1)}>
                      <ArrowDown aria-hidden="true" />
                      העברה למטה
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(video)}>
                  <Trash2 aria-hidden="true" />
                  מחיקה
                </DropdownMenuItem>
              </RowMenu>
            </li>
          );
        })}
      </ul>

      {deleting && (
        <DeleteConfirmDialog
          title={`למחוק את הסרטון "${deleting.title}"?`}
          description="הסרטון יוסר גם אצל המתאמנים. אי אפשר לשחזר."
          confirmLabel="מחיקה"
          successMessage="הסרטון נמחק"
          errorMessage="שגיאה במחיקת הסרטון"
          onDelete={() => deleteVideoAction(deleting.id)}
          onSuccess={() => {
            onDeleted(deleting.id);
            router.refresh();
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
