import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** Something wrong with the whole screen, above its content: what, and what to do. */
export function AttentionNote({
  title,
  children,
  role,
  className,
}: {
  title?: React.ReactNode;
  children?: React.ReactNode;
  role?: "alert" | "status";
  className?: string;
}) {
  return (
    <div
      role={role}
      className={cn("flex items-start gap-2.5 rounded-xl border border-attention-border bg-attention px-3.5 py-3 text-sm text-attention-ink", className)}
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 leading-snug">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
