"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

export type AssessmentsView = "month" | "all";

/** The filters both views have; each view's own ones stay behind. */
const SHARED_PARAMS = ["q", "age", "branch"];

const VIEWS: { view: AssessmentsView; label: string }[] = [
  { view: "month", label: "לפי חודש" },
  { view: "all", label: "כל השחקנים" },
];

export function AssessmentsViewSwitch({ active }: { active: AssessmentsView }) {
  const params = useSearchParams();
  const hrefOf = (view: AssessmentsView) => {
    const kept = SHARED_PARAMS.flatMap((key) => {
      const value = params.get(key);
      return value ? [[key, value]] : [];
    });
    const query = new URLSearchParams(view === "all" ? [["view", "all"], ...kept] : kept).toString();
    return `/admin/assessments${query ? `?${query}` : ""}`;
  };
  return (
    <nav
      aria-label="תצוגת המבדקים"
      className="flex w-full gap-1 rounded-xl border border-forest/10 bg-card p-1 lg:w-auto"
    >
      {VIEWS.map(({ view, label }) => (
        <Link
          key={view}
          href={hrefOf(view)}
          aria-current={view === active ? "page" : undefined}
          className={cn(
            "flex h-10 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-3.5 text-sm font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
            view === active ? "bg-forest text-brand-lime" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
