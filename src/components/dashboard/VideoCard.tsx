"use client";

import { useState } from "react";
import { toast } from "sonner";
import { markVideoWatchedAction } from "@/lib/actions/video-progress";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Play, Clock, CheckCircle2, ExternalLink } from "lucide-react";
import type { WorkoutVideo } from "@/types/database";

interface VideoCardProps {
  video: WorkoutVideo;
  watched: boolean;
}

export function VideoCard({ video, watched: initialWatched }: VideoCardProps) {
  const [watched, setWatched] = useState(initialWatched);
  const [open, setOpen] = useState(false);

  const markAsWatched = async () => {
    if (watched) return;

    const result = await markVideoWatchedAction(video.id);

    if (result.error) {
      toast.error(result.error);
    } else {
      setWatched(true);
    }
  };

  // Extract YouTube video ID from URL (supports watch, shorts, and youtu.be formats)
  const getYouTubeId = (url: string) => {
    const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/(?:shorts\/)?)([^&?]+)/);
    return match ? match[1] : null;
  };

  const youtubeId = getYouTubeId(video.youtube_url);

  return (
    <Card className={`overflow-hidden py-0 text-forest ${watched ? "border-done-ink/15 bg-done" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          {/* Thumbnail / Play Button */}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button
                className="relative flex-shrink-0 w-32 h-20 bg-chip rounded-xl overflow-hidden group"
                onClick={() => markAsWatched()}
                aria-label={`צפה בסרטון: ${video.title}`}
              >
                {youtubeId ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={`https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg`}
                    alt={video.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-chip">
                    <Play className="h-8 w-8 text-forest" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="bg-white rounded-full p-2">
                    <Play className="h-6 w-6 text-forest" />
                  </div>
                </div>
              </button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl p-0" aria-describedby={undefined}>
              <DialogHeader className="p-4 pb-0">
                <DialogTitle>{video.title}</DialogTitle>
              </DialogHeader>
              <div className="aspect-video">
                {youtubeId ? (
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`}
                    title={video.title}
                    className="border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <p className="text-muted-foreground">סרטון לא זמין</p>
                  </div>
                )}
              </div>
              {youtubeId && (
                <div className="px-4 pb-4 text-center">
                  {/* Content blockers and filtered networks often block only the embed; YouTube itself still plays */}
                  <a
                    href={`https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-bold text-forest underline underline-offset-4"
                  >
                    <ExternalLink className="h-4 w-4" />
                    הסרטון לא נטען? צפייה ביוטיוב
                  </a>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Info */}
          <div className="flex-grow">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-bold">{video.title}</h3>
              {watched && (
                <Badge variant="secondary" className="bg-white/70 font-bold text-done-ink flex-shrink-0">
                  <CheckCircle2 className="h-3 w-3 me-1" />
                  נצפה
                </Badge>
              )}
            </div>
            {video.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {video.description}
              </p>
            )}
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{video.duration_minutes} דקות</span>
              </div>
            </div>
          </div>
        </div>

        {!watched && (
          <Button
            variant="soft"
            size="tap"
            className="w-full mt-4"
            onClick={() => {
              markAsWatched();
              setOpen(true);
            }}
          >
            <Play className="h-4 w-4" />
            צפייה בסרטון
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
