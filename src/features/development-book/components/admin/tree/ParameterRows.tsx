"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ChevronLeft, Trash2 } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { RowMenu } from "@/components/admin/lists/RowMenu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { deleteParameter } from "@/features/development-book/lib/actions/admin-book-parameters";
import {
  reorderParameters,
  type AdminBookCategory,
  type AdminBookParameter,
} from "@/features/development-book/lib/actions/admin-book-categories";
import { drillCountLabel, type FoundParameter } from "@/features/development-book/lib/book-tree";
import { moveOne } from "@/lib/utils/collections";

/** The number, the name and what the parameter holds; the whole of it opens the editor. */
function ParameterLink({ parameter, place }: { parameter: AdminBookParameter; place?: string }) {
  const count = drillCountLabel(parameter.drillCount);
  return (
    <Link
      href={`/admin/book/parameters/${parameter.id}`}
      className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 rounded-lg py-2.5 ps-4 outline-none hover:bg-chip/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <span className="w-6 shrink-0 text-sm tabular-nums text-muted-foreground">{parameter.number}</span>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block break-words font-bold">{parameter.nameHe}</span>
        {(place || count) && (
          <span className="block text-[13px] text-muted-foreground">{[place, count].filter(Boolean).join(" · ")}</span>
        )}
        {!count && <NeedsLook>אין תרגילים</NeedsLook>}
      </span>
    </Link>
  );
}

/** One category's parameters in the players' order, which the arrows change. */
export function ParameterRows({ category }: { category: AdminBookCategory }) {
  const router = useRouter();
  const [busy, startMove] = useTransition();
  const [deleting, setDeleting] = useState<AdminBookParameter | null>(null);
  const { parameters } = category;

  const move = (index: number, step: -1 | 1) =>
    startMove(async () => {
      const result = await reorderParameters(category.id, moveOne(parameters, index, step).map((parameter) => parameter.id));
      if ("error" in result) toast.error(result.error);
      else router.refresh();
    });

  if (parameters.length === 0) {
    return (
      <p className="border-t border-forest/10 px-4 py-10 text-center text-sm text-muted-foreground">
        אין כאן פרמטרים עדיין. הכפתור &quot;פרמטר חדש&quot; מוסיף אחד לקטגוריה הזו.
      </p>
    );
  }
  return (
    <>
      <ul>
        {parameters.map((parameter, index) => (
          <li key={parameter.id} className="flex items-center gap-1 border-t border-forest/10 pe-2">
            <ParameterLink parameter={parameter} />
            <span className="hidden shrink-0 items-center lg:flex">
              <MoveButtons
                name={parameter.nameHe}
                first={index === 0}
                last={index === parameters.length - 1}
                busy={busy}
                onMove={(step) => move(index, step)}
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => setDeleting(parameter)} aria-label={`מחיקת ${parameter.nameHe}`}>
                <Trash2 aria-hidden="true" />
              </Button>
            </span>
            <RowMenu label={`פעולות על ${parameter.nameHe}`} disabled={busy}>
              <DropdownMenuItem disabled={index === 0} onSelect={() => move(index, -1)}>
                <ArrowUp aria-hidden="true" />
                העברה למעלה
              </DropdownMenuItem>
              <DropdownMenuItem disabled={index === parameters.length - 1} onSelect={() => move(index, 1)}>
                <ArrowDown aria-hidden="true" />
                העברה למטה
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(parameter)}>
                <Trash2 aria-hidden="true" />
                מחיקה
              </DropdownMenuItem>
            </RowMenu>
          </li>
        ))}
      </ul>
      {deleting && (
        <DeleteConfirmDialog
          key={deleting.id}
          title={`למחוק את הפרמטר "${deleting.nameHe}"?`}
          description="התרגילים ושורות הגיל שלו יימחקו איתו. אי אפשר לשחזר."
          confirmLabel="מחיקה"
          successMessage="הפרמטר נמחק"
          errorMessage="שגיאה במחיקת פרמטר"
          onDelete={() => deleteParameter(deleting.id)}
          onSuccess={() => router.refresh()}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

/** What the search found in the whole book: no order here, since it is not one category's list. */
export function FoundRows({ found }: { found: readonly FoundParameter<AdminBookParameter>[] }) {
  if (found.length === 0) {
    return <p className="px-4 py-12 text-center text-sm text-muted-foreground">לא נמצאו פרמטרים בשם הזה.</p>;
  }
  return (
    <ul className="divide-y divide-forest/10">
      {found.map(({ parameter, categoryName }) => (
        <li key={parameter.id} className="flex items-center gap-2 pe-4">
          <ParameterLink parameter={parameter} place={categoryName} />
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}
