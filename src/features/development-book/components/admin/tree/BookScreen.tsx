"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { TOP_BAR_BUTTON_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createParameter, type AdminBookCategory } from "@/features/development-book/lib/actions/admin-book-categories";
import { searchBook } from "@/features/development-book/lib/book-tree";
import { BOOK_PATH, BookTabs } from "../BookTabs";
import { CategoryCard } from "./CategoryCard";
import { CategoryForm } from "./CategoryForm";
import { CategoryList } from "./CategoryList";
import { FoundRows } from "./ParameterRows";

interface BookScreenProps {
  categories: AdminBookCategory[];
  /** The category to open on, from the address. */
  initialCategory: string | null;
  isAdmin: boolean;
}

/** The development book for staff: a category, its parameters beside it, and one search over all of them. */
export function BookScreen({ categories, initialCategory, isAdmin }: BookScreenProps) {
  const router = useRouter();
  const [pickedId, setPickedId] = useState(initialCategory);
  const [form, setForm] = useState<"new" | "edit" | null>(null);
  const [search, setSearch] = useState("");
  const [adding, startAdd] = useTransition();

  const open = categories.find((category) => category.id === pickedId) ?? categories[0] ?? null;
  const index = open ? categories.indexOf(open) : -1;
  const searching = search.trim() !== "";

  // In the address too, so the way back from a parameter lands on its category.
  const pick = (id: string) => {
    setPickedId(id);
    setForm(null);
    window.history.replaceState(null, "", `${BOOK_PATH}?category=${id}`);
  };

  const addParameter = () =>
    startAdd(async () => {
      if (!open) return;
      const result = await createParameter(open.id);
      if ("error" in result) toast.error(result.error);
      else if (result.parameterId) router.push(`/admin/book/parameters/${result.parameterId}`);
    });

  return (
    <div className="space-y-4">
      {open && (
        <TopBarActions>
          <Button variant="brand" className={TOP_BAR_BUTTON_CLASS} onClick={addParameter} disabled={adding} aria-label={`פרמטר חדש בקטגוריה ${open.nameHe}`}>
            {adding ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
            <span>
              <span className="max-lg:hidden">פרמטר </span>חדש
            </span>
          </Button>
        </TopBarActions>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <BookTabs active="parameters" isAdmin={isAdmin} />
        <FilterBar search={search} onSearchChange={setSearch} searchLabel="חיפוש פרמטר בכל הספר" filters={[]} className="lg:w-80 lg:[&>div]:max-w-none" />
      </div>

      {searching ? (
        <div className={LIST_CARD_CLASS}>
          <FoundRows found={searchBook(categories, search)} />
        </div>
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-5 lg:space-y-0">
          <CategoryList
            categories={categories}
            openId={form === "new" ? null : (open?.id ?? null)}
            onOpen={pick}
            onNew={() => setForm("new")}
          />
          {form ? (
            <CategoryForm
              key={form === "new" ? "new" : open?.id}
              category={form === "new" ? null : open}
              onClose={() => setForm(null)}
              onSaved={(id) => (id ? pick(id) : setForm(null))}
            />
          ) : open ? (
            <CategoryCard
              key={open.id}
              category={open}
              first={index === 0}
              last={index === categories.length - 1}
              onEdit={() => setForm("edit")}
              onDeleted={() => setPickedId(null)}
            />
          ) : (
            <Card className="p-8 text-center text-sm text-muted-foreground">אין קטגוריות עדיין. מתחילים מ&quot;קטגוריה חדשה&quot;.</Card>
          )}
        </div>
      )}
    </div>
  );
}
