import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The level card's dark pitch frame, shared by the card, its loading and its error state. */
export function LevelCardFrame({
  children,
  className,
  ...rest
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      aria-labelledby="level-card-heading"
      data-tour="level-card"
      className={cn("flex flex-col gap-4 overflow-hidden rounded-2xl bg-forest px-4 pb-4 pt-3.5 text-[#f5f5f0]", className)}
      {...rest}
    >
      {children}
    </section>
  );
}

export function LevelCardHeading() {
  return (
    <h2 id="level-card-heading" className="text-sm font-bold text-[#b9cbb0]">
      הרמה שלי
    </h2>
  );
}
