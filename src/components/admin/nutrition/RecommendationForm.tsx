"use client";

import { useState, useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import type { NutritionRecommendationRow } from "@/features/nutrition/types";
import { upsertRecommendation } from "@/features/nutrition";

interface RecommendationFormProps {
  userId: string;
  existingRecommendation: NutritionRecommendationRow | null;
}

export function RecommendationForm({
  userId,
  existingRecommendation,
}: RecommendationFormProps) {
  const [text, setText] = useState(
    existingRecommendation?.recommendation_text || ""
  );

  type FormState = { success: boolean; error: string | undefined };

  const [, formAction, isPending] = useActionState(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async (prevState: FormState, /* formData */ _: FormData) => {
      if (text.trim().length < 10) {
        toast.error("ההמלצה חייבת להכיל לפחות 10 תווים");
        return prevState;
      }

      const result = await upsertRecommendation(userId, text);

      if (result.success) {
        toast.success("ההמלצות נשמרו בהצלחה");
      } else {
        toast.error(result.error || "שגיאה בשמירת ההמלצות");
      }

      return { success: result.success, error: result.error };
    },
    { success: false, error: undefined }
  );

  return (
    <PlayerCard title="המלצות אישיות">
      <form action={formAction} className="space-y-3">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          aria-label="המלצות אישיות"
          placeholder="מה לאכול לפני ואחרי אימון, שתייה, ארוחות שחסרות"
          className="min-h-36 rounded-xl border-forest/50 bg-card text-[15px] shadow-none"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="brand" size="tap" disabled={isPending}>
            {isPending ? "שומר..." : "שמירת ההמלצות"}
          </Button>
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">השחקן רואה אותן במסך התזונה שלו</p>
        </div>
      </form>
    </PlayerCard>
  );
}
