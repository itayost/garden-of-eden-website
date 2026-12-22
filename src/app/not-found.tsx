import Link from "next/link";
import { Home, ArrowLeft, SearchX } from "lucide-react";
import { CardIcon, HomeCard } from "@/components/dashboard/home-card";
import { Button } from "@/components/ui/button";

/**
 * Every unknown address lands here, outside any layout, so it carries the
 * trainee area's look itself: the paper ground and one white card.
 */
export default function NotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="trainee-area outline-none min-h-dvh flex items-center justify-center bg-background px-4"
    >
      <HomeCard className="w-full max-w-md items-center gap-4 p-6 text-center">
        <CardIcon icon={SearchX} />
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-extrabold">הדף לא נמצא</h1>
          <p className="text-sm text-muted-foreground">
            הדף שחיפשתם לא קיים או שהועבר למיקום אחר.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="brand" size="tap" asChild>
            <Link href="/dashboard">
              לאזור האישי
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <Button variant="soft" size="tap" asChild>
            <Link href="/">
              <Home className="size-4" />
              לדף הבית
            </Link>
          </Button>
        </div>
      </HomeCard>
    </main>
  );
}
