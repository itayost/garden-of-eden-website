import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** What a row still needs from someone, in words: the only colour in a list. */
export function NeedsLook({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px] font-semibold text-attention-ink", className)}>
      <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </span>
  );
}
