"use client";

import { useState, useCallback, useSyncExternalStore } from "react";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
import { Button } from "@/components/ui/button";
import { Calendar, ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import { shouldShowNutritionMeeting } from "../lib/utils";

const DISMISS_KEY = "nutrition-meeting-banner-dismissed";

function useDismissed() {
  const subscribe = useCallback((callback: () => void) => {
    window.addEventListener("storage", callback);
    return () => window.removeEventListener("storage", callback);
  }, []);
  const getSnapshot = useCallback(() => localStorage.getItem(DISMISS_KEY) === "true", []);
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}

interface NutritionMeetingBannerProps {
  userCreatedAt: string;
  className?: string;
}

export function NutritionMeetingBanner({
  userCreatedAt,
  className,
}: NutritionMeetingBannerProps) {
  const dismissed = useDismissed();
  const [localDismissed, setLocalDismissed] = useState(false);

  if (
    dismissed ||
    localDismissed ||
    !userCreatedAt ||
    !shouldShowNutritionMeeting(userCreatedAt)
  ) {
    return null;
  }

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, "true");
    setLocalDismissed(true);
  };

  return (
    <HomeCard className={className}>
      <HomeCardHeading
        icon={Calendar}
        as="p"
        title="זמן לפגישת תזונה"
        subtitle="חלף חודש מההצטרפות שלך - מומלץ לתאם פגישה עם יועצ/ת תזונה"
        end={
          <button
            type="button"
            onClick={handleDismiss}
            className="inline-flex size-10 shrink-0 items-center justify-center self-start rounded-xl text-muted-foreground hover:bg-forest/5 hover:text-forest"
            aria-label="סגור"
          >
            <X className="size-4" />
          </button>
        }
      />
      <Button asChild variant="soft" size="tap" className="self-start">
        <Link href="/dashboard/nutrition">
          לדף התזונה
          <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </Button>
    </HomeCard>
  );
}
