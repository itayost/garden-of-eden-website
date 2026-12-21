"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { cn } from "@/lib/utils";
import { Filter } from "lucide-react";

interface MyContentToggleProps {
  showAll: boolean;
}

export function MyContentToggle({ showAll }: MyContentToggleProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const toggle = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (showAll) {
      params.delete("all");
    } else {
      params.set("all", "1");
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }, [router, pathname, searchParams, showAll]);

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "border-forest/10 bg-card text-forest hover:border-forest/25"
      )}
    >
      <Filter className="h-3.5 w-3.5 shrink-0" />
      {showAll ? "הצג תכנים שלי בלבד" : "הצג הכל"}
    </button>
  );
}
