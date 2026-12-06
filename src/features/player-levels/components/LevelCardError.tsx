"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { LevelCardFrame, LevelCardHeading } from "./LevelCardFrame";

/**
 * The card when the level could not be read. It says the points are safe
 * (the ledger is untouched by a failed read) and offers one retry, which
 * reloads the dashboard's data in place. `onReset` lets an error boundary
 * clear itself before the reload.
 */
export function LevelCardError({ onReset }: { onReset?: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const retry = () => {
    startTransition(() => {
      onReset?.();
      router.refresh();
    });
  };

  return (
    <LevelCardFrame className="gap-3">
      <LevelCardHeading />
      <div role="alert" className="flex flex-col gap-1">
        <p className="text-base font-extrabold leading-snug">לא הצלחנו לטעון את הרמה שלך</p>
        <p className="text-sm text-[#b9cbb0]">הנקודות שלך שמורות. זו רק תקלה בטעינה.</p>
      </div>
      <button
        type="button"
        onClick={retry}
        disabled={pending}
        className={cn(
          "flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-brand-lime px-5 text-sm font-extrabold text-forest transition-opacity",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-lime focus-visible:ring-offset-2 focus-visible:ring-offset-forest",
          "disabled:cursor-wait disabled:opacity-70",
        )}
      >
        <RotateCw className={cn("h-4 w-4", pending && "motion-safe:animate-spin")} strokeWidth={2.6} aria-hidden />
        {pending ? "טוענים..." : "לנסות שוב"}
      </button>
    </LevelCardFrame>
  );
}
