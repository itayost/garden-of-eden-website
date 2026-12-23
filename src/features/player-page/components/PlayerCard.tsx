import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A card of the trainee page: a title, something at its far side, and the content. */
export function PlayerCard({
  title,
  end,
  subtitle,
  className,
  children,
}: {
  title: ReactNode;
  end?: ReactNode;
  subtitle?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("gap-3 p-4 lg:p-5", className)}>
      <div>
        <div className="flex min-h-8 items-center justify-between gap-3">
          <h2 className="text-[17px] font-bold leading-snug">{title}</h2>
          {end}
        </div>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </Card>
  );
}

const CHIP_TONE = {
  neutral: "bg-chip text-forest",
  done: "bg-done text-done-ink",
  attention: "bg-attention-chip text-attention-ink",
  danger: "bg-destructive/10 text-destructive",
} as const;

export type ChipTone = keyof typeof CHIP_TONE;

export function StateChip({ tone = "neutral", children }: { tone?: ChipTone; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-bold", CHIP_TONE[tone])}>
      {children}
    </span>
  );
}

/** A day and month ("22.12") in the display face the trainee area uses for numbers. */
export function DayNumber({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("shrink-0 font-[family-name:var(--font-bebas)] text-[21px] leading-none tabular-nums", className)}>
      {children}
    </span>
  );
}

/** A quiet link at a card's far side; a 44px target on a phone. */
export const CARD_LINK_CLASS =
  "inline-flex min-h-11 items-center text-sm font-semibold text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest lg:min-h-8";
