import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { getYouTubeId, getYouTubeThumbnail } from "@/lib/utils/youtube";

/** A video's picture from YouTube; the play mark stands alone while the link is not one. */
export function VideoThumb({ url, large = false, className }: { url: string; large?: boolean; className?: string }) {
  const videoId = getYouTubeId(url);
  return (
    <span
      className={cn("relative grid aspect-video shrink-0 place-items-center overflow-hidden bg-forest text-brand-lime", className)}
      aria-hidden="true"
    >
      <Play className={large ? "size-7" : "size-5"} />
      {/* A background, not an <img>: a picture that cannot load leaves the play mark, never a broken icon. */}
      {videoId && (
        <span
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${getYouTubeThumbnail(videoId, large ? "hqdefault" : "mqdefault")})` }}
        />
      )}
    </span>
  );
}
