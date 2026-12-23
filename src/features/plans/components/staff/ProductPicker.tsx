"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { shownBlurb } from "@/lib/plans/blurb";
import { periodFor } from "@/lib/plans/plan-period";
import type { PlanProduct } from "@/types/plans";
import { shekels } from "../../lib/sale-summary";
import { SegmentChoice } from "./SegmentChoice";

type PickerProduct = PlanProduct & { branchName?: string };

const branchOf = (product: PickerProduct) => product.branchName ?? "";

/**
 * Compact product rows for a phone: name, price, one tap. A list that spans
 * branches shows one branch at a time; moving to another drops the pick, so
 * what is sold is always in sight.
 */
export function ProductPicker({
  products,
  selectedId,
  onSelect,
  disabled,
}: {
  products: PickerProduct[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  disabled?: boolean;
}) {
  const branches = [...new Set(products.map(branchOf))];
  const selected = products.find((product) => product.id === selectedId);
  const [picked, setPicked] = useState<string | null>(null);
  const branch = selected ? branchOf(selected) : (picked ?? branches[0]);
  const chooseBranch = (next: string) => {
    if (next === branch) return;
    setPicked(next);
    onSelect(null);
  };

  return (
    <div className="space-y-2">
      <Label>מסלול</Label>
      {branches.length > 1 && (
        <SegmentChoice
          label="סניף"
          options={branches.map((name) => ({ value: name, label: name || "ללא סניף" }))}
          value={branch}
          onChange={chooseBranch}
          disabled={disabled}
        />
      )}
      <div className="divide-y divide-forest/10 rounded-xl border border-forest/15" role="radiogroup" aria-label="מסלול">
        {products
          .filter((product) => branchOf(product) === branch)
          .map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              picked={product.id === selectedId}
              onPick={() => onSelect(product.id)}
              disabled={disabled}
            />
          ))}
      </div>
    </div>
  );
}

function ProductRow({
  product,
  picked,
  onPick,
  disabled,
}: {
  product: PickerProduct;
  picked: boolean;
  onPick: () => void;
  disabled?: boolean;
}) {
  const detail = [shownBlurb(product.blurb_he), periodFor(product)].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      disabled={disabled}
      onClick={onPick}
      className={cn(
        "flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start outline-none ring-inset transition-colors first:rounded-t-xl last:rounded-b-xl focus-visible:ring-[3px] focus-visible:ring-ring",
        picked ? "rounded-xl bg-chip ring-2 ring-forest" : "hover:bg-chip/50",
      )}
    >
      <span className="min-w-0">
        <span className="block truncate font-semibold">{product.name_he}</span>
        <span className="block truncate text-[13px] text-muted-foreground">{detail}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2 font-bold tabular-nums">
        {shekels(product.price_ils)}
        {picked && <Check className="size-4" aria-hidden="true" />}
      </span>
    </button>
  );
}
