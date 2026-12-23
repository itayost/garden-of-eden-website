"use client";

import { Plus } from "lucide-react";
import { ChipCount, FILTER_CHIP_ROW_CLASS, filterChipClass } from "@/components/admin/lists/FilterChips";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { AdminBookCategory } from "@/features/development-book/lib/actions/admin-book-categories";
import { cn } from "@/lib/utils";

interface CategoryListProps {
  categories: readonly AdminBookCategory[];
  openId: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
}

/** The categories in the players' order: a column on a computer, chips on a phone. */
export function CategoryList({ categories, openId, onOpen, onNew }: CategoryListProps) {
  return (
    <>
      <Card className="hidden gap-2 p-3 lg:flex">
        <nav aria-label="קטגוריות">
          <ul className="space-y-1">
            {categories.map((category) => (
              <li key={category.id}>
                <button
                  type="button"
                  aria-current={category.id === openId ? "true" : undefined}
                  onClick={() => onOpen(category.id)}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-start leading-snug outline-none ring-inset transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
                    category.id === openId ? "bg-chip font-bold ring-2 ring-forest" : "font-medium hover:bg-chip/50",
                  )}
                >
                  <span className="min-w-0 break-words">{category.nameHe}</span>
                  <ChipCount>{category.parameters.length}</ChipCount>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <Button type="button" variant="ghost" className="h-10 rounded-xl font-bold" onClick={onNew}>
          <Plus aria-hidden="true" />
          קטגוריה חדשה
        </Button>
      </Card>

      <nav aria-label="קטגוריות" className={cn(FILTER_CHIP_ROW_CLASS, "lg:hidden")}>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            aria-current={category.id === openId ? "true" : undefined}
            onClick={() => onOpen(category.id)}
            className={filterChipClass(category.id === openId)}
          >
            {category.nameHe}
            <ChipCount>{category.parameters.length}</ChipCount>
          </button>
        ))}
        <button type="button" onClick={onNew} className={filterChipClass(false)}>
          <Plus className="size-4" aria-hidden="true" />
          קטגוריה חדשה
        </button>
      </nav>
    </>
  );
}
