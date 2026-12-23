"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { RowMenu } from "@/components/admin/lists/RowMenu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
  deleteCategory,
  reorderCategory,
  type AdminBookCategory,
} from "@/features/development-book/lib/actions/admin-book-categories";
import { parameterCountLabel } from "@/features/development-book/lib/book-tree";
import { ParameterRows } from "./ParameterRows";

interface CategoryCardProps {
  category: AdminBookCategory;
  first: boolean;
  last: boolean;
  onEdit: () => void;
  onDeleted: () => void;
}

/** The open category: its own actions above, its parameters below. */
export function CategoryCard({ category, first, last, onEdit, onDeleted }: CategoryCardProps) {
  const router = useRouter();
  const [busy, startMove] = useTransition();
  const [deleting, setDeleting] = useState(false);

  const move = (step: -1 | 1) =>
    startMove(async () => {
      const result = await reorderCategory(category.id, step === 1 ? "down" : "up");
      if ("error" in result) toast.error(result.error);
      else router.refresh();
    });

  return (
    <section className={LIST_CARD_CLASS} aria-label={category.nameHe}>
      <div className="flex items-center justify-between gap-3 py-2.5 pe-2 ps-4 lg:py-3.5">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-bold leading-snug lg:text-xl">{category.nameHe}</h2>
          <p className="text-[13px] text-muted-foreground">{parameterCountLabel(category.parameters.length)}</p>
        </div>
        <div className="hidden shrink-0 items-center gap-0.5 lg:flex">
          <Button type="button" variant="outline" className="me-1 rounded-xl" onClick={onEdit}>
            <Pencil aria-hidden="true" />
            עריכת הקטגוריה
          </Button>
          <MoveButtons name={`הקטגוריה ${category.nameHe}`} first={first} last={last} busy={busy} onMove={move} />
          <Button type="button" variant="ghost" size="icon" onClick={() => setDeleting(true)} aria-label={`מחיקת הקטגוריה ${category.nameHe}`}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
        <RowMenu label={`פעולות על הקטגוריה ${category.nameHe}`} disabled={busy}>
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil aria-hidden="true" />
            עריכה
          </DropdownMenuItem>
          <DropdownMenuItem disabled={first} onSelect={() => move(-1)}>
            <ArrowUp aria-hidden="true" />
            העברה קדימה
          </DropdownMenuItem>
          <DropdownMenuItem disabled={last} onSelect={() => move(1)}>
            <ArrowDown aria-hidden="true" />
            העברה אחורה
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
            <Trash2 aria-hidden="true" />
            מחיקה
          </DropdownMenuItem>
        </RowMenu>
      </div>
      <ParameterRows category={category} />
      {deleting && (
        <DeleteConfirmDialog
          title={`למחוק את הקטגוריה "${category.nameHe}"?`}
          description={
            category.parameters.length > 0
              ? `${parameterCountLabel(category.parameters.length)} והתרגילים שלהם יימחקו איתה. אי אפשר לשחזר.`
              : "אי אפשר לשחזר."
          }
          confirmLabel="מחיקה"
          successMessage="הקטגוריה נמחקה"
          errorMessage="שגיאה במחיקת קטגוריה"
          onDelete={() => deleteCategory(category.id)}
          onSuccess={() => {
            onDeleted();
            router.refresh();
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </section>
  );
}
