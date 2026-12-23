"use client";

import { Check, ChevronLeft, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatIls } from "@/lib/utils/money";
import type { PlanProduct } from "@/types/plans";
import { PER_MONTH, catalogGroups, catalogRow } from "../lib/catalog-rows";

interface PlanCatalogProps {
  products: PlanProduct[];
  selectedId: string | null;
  onSelect: (product: PlanProduct) => void;
}

/** One plan, one row, one press: choosing it goes on to the details. */
function PlanRow({ product, selected, onSelect }: { product: PlanProduct; selected: boolean; onSelect: () => void }) {
  const row = catalogRow(product);
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex w-full items-center gap-3.5 px-4 py-[15px] text-start transition-colors focus-visible:relative focus-visible:z-10",
        selected ? "rounded-2xl bg-chip ring-2 ring-inset ring-forest" : "hover:bg-forest/[0.03]",
      )}
    >
      <span className="min-w-0 flex-1 space-y-0.5 text-sm text-muted-foreground">
        <span className="block text-[16.5px] font-bold leading-snug text-forest">{product.name_he}</span>
        {row.blurb && <span className="block">{row.blurb}</span>}
        {row.period && <span className="block">{row.period}</span>}
        {row.installments && <span className="block text-[13.5px]">{row.installments}</span>}
        {product.gift_he && (
          <span className="flex items-start gap-1.5 pt-1 text-[13.5px] font-semibold text-forest">
            <Gift className="mt-0.5 size-[17px] shrink-0" aria-hidden />
            {product.gift_he}
          </span>
        )}
      </span>
      <span className="shrink-0 text-end leading-tight">
        <span className="block text-[22px] font-extrabold">{formatIls(product.price_ils)}</span>
        {row.perMonth && <span className="block text-[13px] text-muted-foreground">{PER_MONTH}</span>}
      </span>
      {selected ? (
        <span className="flex h-[26px] shrink-0 items-center gap-1 rounded-full bg-forest px-2.5 text-[12.5px] font-bold text-brand-lime">
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
          נבחר
        </span>
      ) : (
        <ChevronLeft className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      )}
    </button>
  );
}

/** The branch's plans in two lists: training plans, then Add-ons. */
export function PlanCatalog({ products, selectedId, onSelect }: PlanCatalogProps) {
  return (
    <div className="space-y-5">
      {catalogGroups(products).map((group) => (
        <section key={group.title} className="space-y-2.5">
          <h2 className="text-[17px] font-bold">{group.title}</h2>
          <ul className="divide-y divide-forest/12 rounded-2xl border border-forest/12 bg-white">
            {group.products.map((product) => (
              <li key={product.id}>
                <PlanRow product={product} selected={product.id === selectedId} onSelect={() => onSelect(product)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
