"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Reads the board again without a full page load. */
export function RefreshButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => start(() => router.refresh())}
      className="h-9 flex-none"
    >
      <RefreshCw className={cn("size-4", pending && "animate-spin")} aria-hidden="true" />
      {pending ? "טוען" : "רענון"}
    </Button>
  );
}
