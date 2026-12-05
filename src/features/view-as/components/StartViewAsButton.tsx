"use client";

import { useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { startViewAsAction } from "../lib/actions/view-as";
import { connectionFailureText } from "../lib/rules";

/**
 * Opens the trainee area as this Trainee, read only. On success the action
 * redirects to /dashboard; a refusal comes back as a toast.
 */
export function StartViewAsButton({ traineeId, className }: { traineeId: string; className?: string }) {
  const [pending, startTransition] = useTransition();

  const start = () =>
    startTransition(async () => {
      try {
        const result = await startViewAsAction(traineeId);
        if (result?.error) toast.error(result.error);
      } catch (error) {
        // The action redirects on success: let Next's navigation through.
        unstable_rethrow(error);
        toast.error(connectionFailureText(navigator.onLine));
      }
    });

  return (
    <button
      type="button"
      onClick={start}
      disabled={pending}
      aria-busy={pending}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-70",
        className,
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin text-brand-lime" aria-hidden="true" />
      ) : (
        <Eye className="size-4 text-brand-lime" aria-hidden="true" />
      )}
      צפה כשחקן
    </button>
  );
}
