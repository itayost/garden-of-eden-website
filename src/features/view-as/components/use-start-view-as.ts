"use client";

import { useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";
import { startViewAsAction } from "../lib/actions/view-as";
import { connectionFailureText } from "../lib/rules";

/**
 * Opens the trainee area as this Trainee, read only. On success the action
 * redirects to /dashboard; a refusal comes back as a toast.
 */
export function useStartViewAs(traineeId: string): { pending: boolean; start: () => void } {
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

  return { pending, start };
}
