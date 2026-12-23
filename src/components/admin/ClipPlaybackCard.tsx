import { clipExpiresAt } from "@/features/clips/lib/clip-time";
import { getClipWithSignedUrlForAdmin } from "@/features/clips/lib/actions/clips";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { israelDateStr } from "@/lib/utils/israel-time";
import { shortDate } from "@/lib/utils/iso-date";

interface ClipPlaybackCardProps {
  userId: string;
}

/** The clip the player uploaded. On a phone it comes before the training history, and after it when there is none. */
export async function ClipPlaybackCard({ userId }: ClipPlaybackCardProps) {
  const result = await getClipWithSignedUrlForAdmin(userId);

  return (
    <PlayerCard title="הסרטון של השחקן" className={result ? "order-2" : "order-5"}>
      {result?.signedUrl ? (
        <>
          <video
            controls
            preload="metadata"
            className="max-h-[60vh] w-full rounded-xl bg-black"
            src={result.signedUrl}
          />
          <p className="text-sm text-muted-foreground">
            הועלה ב-{shortDate(israelDateStr(result.clip.uploaded_at))}, יימחק ב-
            {shortDate(israelDateStr(clipExpiresAt(result.clip.uploaded_at)))}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {result ? "לא ניתן לטעון את הסרטון כעת" : "השחקן לא העלה סרטון"}
        </p>
      )}
    </PlayerCard>
  );
}
