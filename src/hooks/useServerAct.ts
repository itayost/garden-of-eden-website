"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

/**
 * Runs a server action from a staff screen: its refusal is shown, a success
 * runs `onDone` and reads the page again.
 */
export function useServerAct() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const run = <R extends object>(act: () => Promise<R>, onDone?: (result: R) => void) =>
    start(async () => {
      const result = await act();
      const error = "error" in result ? result.error : null;
      if (typeof error === "string" && error) {
        toast.error(error);
        return;
      }
      onDone?.(result);
      router.refresh();
    });
  return { busy, run };
}
