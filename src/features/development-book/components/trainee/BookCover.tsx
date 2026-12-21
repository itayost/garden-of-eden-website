import Link from "next/link";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandProgress } from "@/components/ui/brand-progress";
import { buttonVariants } from "@/components/ui/button";
import { countDoneInParameter } from "@/features/development-book/lib/progress-utils";
import type {
  AgeGroup,
  BookCategoryWithParameters,
  DrillProgressMap,
} from "@/features/development-book/lib/types";

interface BookCoverProps {
  categories: BookCategoryWithParameters[];
  ageGroup: AgeGroup | null;
  position: string | null;
  showAll: boolean;
  doneMap: DrillProgressMap;
}

export function BookCover({
  categories,
  ageGroup,
  position,
  showAll,
  doneMap,
}: BookCoverProps) {
  const totalParameters = categories.reduce(
    (sum, cat) => sum + cat.parameters.length,
    0
  );
  const totalDrills = categories.reduce(
    (sum, cat) =>
      sum + cat.parameters.reduce((pSum, param) => pSum + param.drills.length, 0),
    0
  );

  // Aggregate progress across all parameters in all categories
  const { doneDrills } = categories.reduce(
    (acc, cat) => {
      for (const param of cat.parameters) {
        const counts = countDoneInParameter(param, doneMap);
        acc.doneDrills += counts.done;
      }
      return acc;
    },
    { doneDrills: 0 }
  );

  const stats = [
    { value: categories.length, label: "קטגוריות" },
    { value: totalParameters, label: "פרמטרים" },
    { value: totalDrills, label: "תרגילים" },
  ];

  return (
    <div className="mb-3 space-y-4 rounded-2xl border border-forest/10 bg-card p-4 text-forest sm:p-6">
      {/* Title */}
      <div>
        <h1 className="text-[28px] font-extrabold leading-tight">ספר פיתוח שחקן</h1>
        <p className="text-sm text-muted-foreground">
          מסלול מאורגן לפיתוח מיומנויות כדורגל
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl bg-chip px-3 py-2 text-center">
            <p className="font-display text-[28px] leading-none tabular-nums">{stat.value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Progress block */}
      {totalDrills > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-muted-foreground tabular-nums">
            {doneDrills}/{totalDrills} תרגילים הושלמו
          </p>
          <BrandProgress
            value={doneDrills}
            max={totalDrills}
            size="sm"
            label={`${doneDrills} מתוך ${totalDrills} תרגילים הושלמו`}
          />
        </div>
      )}

      {/* Context chips + parents CTA row */}
      <div className="flex flex-wrap items-center gap-2">
        {ageGroup && (
          <span className="inline-flex items-center gap-1 rounded-full bg-chip px-3 py-1 text-xs font-bold">
            <BookOpen className="h-3 w-3 shrink-0" />
            {ageGroup}
          </span>
        )}
        {position && (
          <span className="inline-flex items-center rounded-full bg-chip px-3 py-1 text-xs font-bold">
            {position}
          </span>
        )}
        {showAll && (
          <span className="inline-flex items-center rounded-full border border-forest/10 px-3 py-1 text-xs font-medium text-muted-foreground">
            כל התכנים
          </span>
        )}

        {/* Parents CTA */}
        <Link
          href="/dashboard/book/parents"
          className={cn(buttonVariants({ variant: "soft", size: "sm" }), "ms-auto rounded-full")}
        >
          תוכן להורים
        </Link>
      </div>
    </div>
  );
}
