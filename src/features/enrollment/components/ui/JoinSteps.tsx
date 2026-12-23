import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface JoinStepsProps {
  steps: readonly string[];
  /** Index of the step the parent is on. */
  current: number;
  /** Everything is behind them: every step is ticked. */
  done?: boolean;
}

/** Where the parent is in the sign-up: done, here (forest with lime), still ahead. */
export function JoinSteps({ steps, current, done = false }: JoinStepsProps) {
  return (
    <ol aria-label="שלבי ההרשמה" className="flex gap-1.5">
      {steps.map((step, index) => {
        const passed = done || index < current;
        const here = !passed && index === current;
        return (
          <li
            key={step}
            aria-current={here ? "step" : undefined}
            className={cn(
              "flex h-[34px] flex-1 items-center justify-center gap-1 rounded-[10px] border text-sm",
              passed && "border-chip bg-chip font-semibold text-forest",
              here && "border-forest bg-forest font-bold text-brand-lime",
              !passed && !here && "border-forest/12 font-medium text-muted-foreground",
            )}
          >
            {passed && <Check className="size-[15px]" strokeWidth={2.6} aria-label="הושלם" />}
            {step}
          </li>
        );
      })}
    </ol>
  );
}
