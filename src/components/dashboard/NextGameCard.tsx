"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, Pencil, Trash2 } from "lucide-react";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
import { Button } from "@/components/ui/button";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { clearOwnNextGame } from "@/features/next-game/lib/actions/next-game";
import {
  daysUntilGame,
  formatHebrewGameDate,
  gameDayLabel,
} from "@/features/next-game/lib/format";

interface NextGameCardProps {
  game: {
    game_date: string;
    opponent: string;
  } | null;
}

export function NextGameCard({ game }: NextGameCardProps) {
  const router = useRouter();

  if (!game) {
    return (
      <HomeCard>
        <HomeCardHeading icon={Calendar} as="p" title="המשחק הבא שלי" subtitle="כדי שנגיע לראות" />
        <Button asChild variant="brand" size="tap" className="self-start">
          <Link href="/dashboard/forms/next-game">הוספת משחק</Link>
        </Button>
      </HomeCard>
    );
  }

  const dayLabel = gameDayLabel(daysUntilGame(game.game_date));

  return (
    <HomeCard>
      <HomeCardHeading
        icon={Calendar}
        title="המשחק הבא שלי"
        subtitle={`${formatHebrewGameDate(game.game_date)} · נגד ${game.opponent}`}
        end={
          <span className="shrink-0 self-start rounded-full bg-chip px-2.5 py-0.5 text-xs font-bold">{dayLabel}</span>
        }
      />
      <p className="text-xs text-muted-foreground">כדי שנגיע לראות</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="soft" size="tap">
          <Link href="/dashboard/forms/next-game">
            <Pencil className="size-4" aria-hidden="true" />
            עריכה
          </Link>
        </Button>
        <DeleteConfirmDialog
          title="מחיקת המשחק הבא?"
          description="ניתן יהיה להוסיף משחק חדש בכל עת."
          confirmLabel="מחיקה"
          loadingLabel="מוחק..."
          successMessage="המשחק נמחק"
          errorMessage="שגיאה במחיקת המשחק"
          onDelete={async () => {
            const result = await clearOwnNextGame();
            if (result.success) return { success: true };
            return { error: result.error ?? "שגיאה במחיקת המשחק" };
          }}
          onSuccess={() => router.refresh()}
          trigger={
            <Button variant="ghost" size="tap" className="text-destructive hover:text-destructive">
              <Trash2 className="size-4" aria-hidden="true" />
              מחיקה
            </Button>
          }
        />
      </div>
    </HomeCard>
  );
}
