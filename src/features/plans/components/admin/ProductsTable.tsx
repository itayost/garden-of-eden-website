"use client";

import { ArrowDown, ArrowUp, Pencil } from "lucide-react";
import { LIST_CARD_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { shownBlurb } from "@/lib/plans/blurb";
import { sessionsLabel } from "@/lib/plans/plan-period";
import { validityLabel } from "@/lib/plans/validity";
import { cn } from "@/lib/utils";
import type { CatalogProduct } from "../../lib/actions/admin-products";
import { shekels } from "../../lib/sale-summary";

export interface BranchGroup {
  name: string;
  products: CatalogProduct[];
}

export const productRowId = (id: string) => `product-${id}`;

interface ProductsTableProps {
  group: BranchGroup;
  editingId: string | null;
  onEdit: (id: string) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  /** A move is being saved. */
  busy: boolean;
}

/** One branch's catalog, in the order the parents see it. */
export function ProductsTable({ group, editingId, onEdit, onMove, busy }: ProductsTableProps) {
  const { products } = group;
  const moves = (index: number) => (
    <MoveButtons
      name={products[index].name_he}
      first={index === 0}
      last={index === products.length - 1}
      busy={busy}
      onMove={(direction) => onMove(index, direction)}
    />
  );

  return (
    <section className={LIST_CARD_CLASS}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 pt-4 max-lg:border-b max-lg:border-forest/10 max-lg:pb-3">
        <h2 className="text-[17px] font-bold">סניף {group.name}</h2>
        <p className="text-[13px] text-muted-foreground">{shownCount(products)}</p>
      </div>

      <Table className={cn("hidden lg:table", LIST_TABLE_CLASS)}>
        <TableHeader>
          <TableRow>
            <TableHead>מסלול</TableHead>
            <TableHead>מחיר</TableHead>
            <TableHead>אימונים</TableHead>
            <TableHead>תוקף</TableHead>
            <TableHead className="w-36">
              <span className="sr-only">סדר ועריכה</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product, index) => (
            <TableRow
              key={product.id}
              data-state={product.id === editingId ? "selected" : undefined}
              className="cursor-pointer data-[state=selected]:bg-chip"
              onClick={() => onEdit(product.id)}
            >
              <TableCell className="whitespace-normal py-2.5">
                <div className={cn("font-bold", !product.is_active && "text-muted-foreground")}>{product.name_he}</div>
                {shownBlurb(product.blurb_he) && (
                  <div className="text-[13px] text-muted-foreground">{shownBlurb(product.blurb_he)}</div>
                )}
                {product.gift_he && <div className="text-[13px] text-muted-foreground">מתנה: {product.gift_he}</div>}
                {(!product.is_active || product.once_per_trainee) && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {!product.is_active && <StateChip>מוסתר</StateChip>}
                    {product.once_per_trainee && <StateChip>חד-פעמי לשחקן חדש</StateChip>}
                  </div>
                )}
              </TableCell>
              <TableCell className="font-bold tabular-nums">{shekels(product.price_ils)}</TableCell>
              <TableCell className="tabular-nums">
                {product.sessions_total ?? <span className="text-muted-foreground">לפי זמן</span>}
              </TableCell>
              <TableCell>{validityLabel(product.duration_days)}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-end gap-0.5">
                  {moves(index)}
                  <Button variant="ghost" size="icon" onClick={() => onEdit(product.id)} aria-label={`עריכת ${product.name_he}`}>
                    <Pencil aria-hidden="true" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <ul className="divide-y divide-forest/10 lg:hidden">
        {products.map((product, index) => (
          <li key={product.id} id={productRowId(product.id)} className="flex items-center gap-1 pe-2">
            <button
              type="button"
              onClick={() => onEdit(product.id)}
              aria-label={`עריכת ${product.name_he}`}
              className="min-w-0 flex-1 py-3 ps-4 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className={cn("block font-bold", !product.is_active && "text-muted-foreground")}>{product.name_he}</span>
              <span className="block text-[13px] text-muted-foreground">
                <span className="font-bold text-foreground">{shekels(product.price_ils)}</span> · {phoneDetail(product)}
              </span>
            </button>
            {moves(index)}
          </li>
        ))}
      </ul>
    </section>
  );
}

function shownCount(products: readonly CatalogProduct[]): string {
  const shown = products.filter((product) => product.is_active).length;
  const hidden = products.length - shown;
  const shownText = shown === 1 ? "אחד מוצג להרשמה" : `${shown} מוצגים להרשמה`;
  return hidden === 0 ? shownText : `${shownText}, ${hidden === 1 ? "אחד מוסתר" : `${hidden} מוסתרים`}`;
}

const phoneDetail = (product: CatalogProduct) =>
  [
    product.sessions_total !== null && sessionsLabel(product.sessions_total),
    validityLabel(product.duration_days),
    product.once_per_trainee && "חד-פעמי",
    !product.is_active && "מוסתר",
  ]
    .filter(Boolean)
    .join(" · ");

interface MoveButtonsProps {
  name: string;
  first: boolean;
  last: boolean;
  busy: boolean;
  onMove: (direction: -1 | 1) => void;
}

function MoveButtons({ name, first, last, busy, onMove }: MoveButtonsProps) {
  const size = "max-lg:size-11";
  return (
    <>
      <Button variant="ghost" size="icon" className={size} onClick={() => onMove(-1)} disabled={busy || first} aria-label={`העברת ${name} למעלה`}>
        <ArrowUp aria-hidden="true" />
      </Button>
      <Button variant="ghost" size="icon" className={size} onClick={() => onMove(1)} disabled={busy || last} aria-label={`העברת ${name} למטה`}>
        <ArrowDown aria-hidden="true" />
      </Button>
    </>
  );
}
