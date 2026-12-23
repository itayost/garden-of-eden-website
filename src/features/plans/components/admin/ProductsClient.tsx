"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { usePhonePanel } from "@/hooks/usePhonePanel";
import { cn } from "@/lib/utils";
import { reorderProductsAction, type CatalogProduct } from "../../lib/actions/admin-products";
import { ProductForm } from "./ProductForm";
import { productRowId, ProductsTable, type BranchGroup } from "./ProductsTable";

/** The catalog per branch, in the branches' order; each keeps its display order. */
function byBranch(products: readonly CatalogProduct[]): BranchGroup[] {
  const groups = new Map<string, BranchGroup & { order: number }>();
  for (const product of products) {
    const name = product.branch?.name_he ?? "ללא סניף";
    const group = groups.get(name) ?? { name, order: product.branch?.order_index ?? Number.MAX_SAFE_INTEGER, products: [] };
    groups.set(name, { ...group, products: [...group.products, product] });
  }
  return [...groups.values()].sort((a, b) => a.order - b.order);
}

/** A table per branch, and the picked product's form beside them (instead of them on a phone). */
export function ProductsClient({ initialProducts }: { initialProducts: CatalogProduct[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [reordering, startReorder] = useTransition();
  const editing = initialProducts.find((product) => product.id === editingId) ?? null;
  const panel = usePhonePanel(editing?.id ?? null, productRowId);

  const close = () => {
    setEditingId(null);
    setDirty(false);
  };
  const edit = (id: string) => {
    if (id === editingId) return;
    if (dirty) {
      toast.error(`השינויים ב${editing?.name_he ?? "מסלול הפתוח"} עוד לא נשמרו. שמרו או בטלו אותם קודם.`);
      return;
    }
    setEditingId(id);
  };

  // Order is per branch: a move swaps two neighbours within one branch's list.
  const move = (group: BranchGroup, index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= group.products.length) return;
    const ids = group.products.map((p) => p.id);
    const reordered = ids.map((id, i) => {
      if (i === index) return ids[target];
      if (i === target) return ids[index];
      return id;
    });
    startReorder(async () => {
      const result = await reorderProductsAction(reordered);
      if ("error" in result) toast.error(result.error);
      else router.refresh();
    });
  };

  return (
    <div className={cn("items-start gap-5", editing && "lg:grid lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_380px]")}>
      <div className={cn("min-w-0 space-y-5", editing && "max-lg:hidden")}>
        {byBranch(initialProducts).map((group) => (
          <ProductsTable
            key={group.name}
            group={group}
            editingId={editing?.id ?? null}
            onEdit={edit}
            onMove={(index, direction) => move(group, index, direction)}
            busy={reordering}
          />
        ))}
      </div>
      {editing && (
        <div ref={panel} className="min-w-0 scroll-mt-20">
          <button
            type="button"
            onClick={close}
            className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
          >
            <ArrowRight className="size-4" aria-hidden="true" />
            חזרה לקטלוג
          </button>
          <ProductForm key={editing.id} product={editing} onDirty={() => setDirty(true)} onClose={close} />
        </div>
      )}
    </div>
  );
}
