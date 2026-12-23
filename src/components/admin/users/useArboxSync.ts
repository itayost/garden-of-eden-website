"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { syncArboxNowAction } from "@/features/plans/lib/actions/arbox-sync-now";

/** Runs the daytime part of the Arbox sync; can take about a minute. */
export function useArboxSync() {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);

  const sync = async () => {
    setSyncing(true);
    const toastId = toast.loading("מסנכרן עם Arbox...");
    try {
      const result = await syncArboxNowAction();
      if ("error" in result) {
        toast.error(result.error, { id: toastId });
        return;
      }
      toast.success(result.message, { id: toastId });
      router.refresh();
    } catch {
      toast.error("הסנכרון עם Arbox נכשל. נסו שוב מאוחר יותר.", { id: toastId });
    } finally {
      setSyncing(false);
    }
  };

  return { syncing, sync };
}
