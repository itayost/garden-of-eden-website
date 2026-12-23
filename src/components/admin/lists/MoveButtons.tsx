"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MoveButtonsProps {
  /** What moves, for a screen reader. */
  name: string;
  first: boolean;
  last: boolean;
  busy?: boolean;
  onMove: (step: -1 | 1) => void;
  className?: string;
}

/** One place up or down in a list staff order by hand. */
export function MoveButtons({ name, first, last, busy = false, onMove, className }: MoveButtonsProps) {
  const size = cn("max-lg:size-11", className);
  return (
    <>
      <Button type="button" variant="ghost" size="icon" className={size} onClick={() => onMove(-1)} disabled={busy || first} aria-label={`העברת ${name} למעלה`}>
        <ArrowUp aria-hidden="true" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className={size} onClick={() => onMove(1)} disabled={busy || last} aria-label={`העברת ${name} למטה`}>
        <ArrowDown aria-hidden="true" />
      </Button>
    </>
  );
}
