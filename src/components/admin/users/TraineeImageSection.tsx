"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { initialsOf } from "@/features/player-page/lib/identity";
import { clearTraineeAvatarUrls, updateTraineeAvatarUrls } from "@/lib/actions/admin-images";
import { TraineeImageUpload } from "./TraineeImageUpload";

interface TraineeImageSectionProps {
  userId: string;
  name: string | null;
  avatarUrl: string | null;
  /** The weekly report and the player summary are a trainee's only. */
  isTrainee: boolean;
}

/** The user's photo: what it is for, adding or replacing it, and removing it. */
export function TraineeImageSection({ userId, name, avatarUrl, isTrainee }: TraineeImageSectionProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);

  const saveUploaded = async (originalUrl: string, processedUrl: string) => {
    const result = await updateTraineeAvatarUrls(userId, originalUrl, processedUrl).catch(() => null);
    if (!result || "error" in result) {
      toast.error("שגיאה בעדכון התמונה");
      return;
    }
    setUploading(false);
    toast.success("תמונת הפרופיל עודכנה בהצלחה");
    router.refresh();
  };

  return (
    <PlayerCard title="תמונה">
      <div className="flex items-center gap-4">
        <Avatar className="size-[72px]">
          <AvatarImage src={avatarUrl ?? undefined} alt="" className="object-cover" />
          <AvatarFallback className="bg-chip text-xl font-bold">{initialsOf(name)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="outline" size="tap" className="lg:h-10 lg:rounded-md" onClick={() => setUploading(true)}>
            <Camera aria-hidden="true" />
            {avatarUrl ? "החלפת תמונה" : "הוספת תמונה"}
          </Button>
          {avatarUrl && (
            <DeleteConfirmDialog
              title="הסרת התמונה"
              description={
                isTrainee
                  ? "התמונה לא תופיע יותר באפליקציה, בדוח השבועי ובסיכום השחקן."
                  : "התמונה לא תופיע יותר באפליקציה."
              }
              confirmLabel="הסרה"
              loadingLabel="מסיר..."
              successMessage="התמונה הוסרה"
              errorMessage="שגיאה בהסרת התמונה"
              onDelete={() => clearTraineeAvatarUrls(userId)}
              onSuccess={() => router.refresh()}
              trigger={
                <Button variant="ghost" size="tap" className="lg:h-10 lg:rounded-md">
                  הסרה
                </Button>
              }
            />
          )}
        </div>
      </div>
      <p className="text-[13.5px] text-muted-foreground">
        {isTrainee && "מופיעה באפליקציה, בדוח השבועי ובסיכום השחקן. "}
        הרקע מוסר לבד.
      </p>

      <Sheet open={uploading} onOpenChange={setUploading}>
        <SheetContent side="left" className="sm:max-w-md" aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle>העלאת תמונת פרופיל</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            <TraineeImageUpload
              traineeUserId={userId}
              currentAvatarUrl={avatarUrl}
              onSuccess={saveUploaded}
              onCancel={() => setUploading(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </PlayerCard>
  );
}
