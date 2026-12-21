import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  BookCategoryWithParameters,
  BookParameterWithChildren,
} from "@/features/development-book/lib/types";

// --- Parameter card for parents view ---

interface ParentsParamCardProps {
  parameter: BookParameterWithChildren;
}

function ParentsParamCard({ parameter }: ParentsParamCardProps) {
  const hasParentsContent = parameter.reportTextHe || parameter.reportHighlightHe;

  if (!hasParentsContent) return null;

  return (
    <div
      className={cn(
        "rounded-2xl border border-forest/10 bg-card text-forest",
        "p-5 space-y-3"
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        {parameter.number !== null && (
          <span className="shrink-0 inline-flex items-center justify-center rounded-lg bg-chip px-2 py-1 text-[10px] font-extrabold text-forest tracking-wider min-w-[36px]">
            {parameter.number}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-sm text-foreground leading-tight">{parameter.nameHe}</h3>
          {parameter.subtitleHe && (
            <p className="text-[11px] text-muted-foreground mt-0.5">{parameter.subtitleHe}</p>
          )}
        </div>
      </div>

      {/* Report text */}
      {parameter.reportTextHe && (
        <p className="text-sm text-muted-foreground leading-relaxed">{parameter.reportTextHe}</p>
      )}

      {/* Report highlight */}
      {parameter.reportHighlightHe && (
        <div className="rounded-xl bg-chip px-4 py-3">
          <p className="text-xs text-forest leading-relaxed font-medium">
            {parameter.reportHighlightHe}
          </p>
        </div>
      )}
    </div>
  );
}

// --- Category section ---

interface CategorySectionProps {
  category: BookCategoryWithParameters;
}

function CategorySection({ category }: CategorySectionProps) {
  const paramsWithContent = category.parameters.filter(
    (p) => p.reportTextHe || p.reportHighlightHe
  );

  if (paramsWithContent.length === 0) return null;

  return (
    <section aria-labelledby={`parents-cat-${category.id}`} className="space-y-3">
      <div className="flex items-center gap-2.5 border-b border-forest/10 pb-2.5 text-forest">
        {category.icon && (
          <span className="text-xl" aria-hidden="true">
            {category.icon}
          </span>
        )}
        <h2
          id={`parents-cat-${category.id}`}
          className="text-base font-extrabold text-forest"
        >
          {category.nameHe}
        </h2>
        <span className="text-[10px] text-muted-foreground tracking-widest ms-auto">
          {paramsWithContent.length} פרמטרים
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {paramsWithContent.map((param) => (
          <ParentsParamCard key={param.id} parameter={param} />
        ))}
      </div>
    </section>
  );
}

// --- Page root ---

interface ParentsPageProps {
  categories: BookCategoryWithParameters[];
}

export function ParentsPage({ categories }: ParentsPageProps) {
  const categoriesWithContent = categories.filter((cat) =>
    cat.parameters.some((p) => p.reportTextHe || p.reportHighlightHe)
  );

  return (
    <div className="space-y-6 pb-16" dir="rtl">
      {/* Back nav */}
      <div>
        <Link
          href="/dashboard/book"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted-foreground transition-colors hover:text-forest"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ספר פיתוח שחקן
        </Link>
      </div>

      {/* Page header */}
      <header className="space-y-1.5">
        <p className="text-[13px] font-bold text-muted-foreground">
          Garden of Eden Soccer Academy
        </p>
        <h1 className="text-[28px] font-extrabold text-forest leading-tight">
          מה אנחנו בונים עם הילד שלך
        </h1>
        <p className="text-sm text-muted-foreground">
          פרמטרי הפיתוח — לפי עמדה ולפי גיל — מה לצפות ומתי
        </p>
      </header>

      {/* Empty state */}
      {categoriesWithContent.length === 0 && (
        <div className="rounded-2xl border border-dashed border-forest/15 py-16 text-center">
          <p className="text-sm text-muted-foreground">אין תוכן להורים זמין לפרופיל שלך</p>
        </div>
      )}

      {/* Categories */}
      {categoriesWithContent.map((category) => (
        <CategorySection key={category.id} category={category} />
      ))}
    </div>
  );
}
