"use client";

import type { ReactNode } from "react";
import type { PlanProduct } from "@/types/plans";
import { JOIN_STEPS } from "../lib/join-steps";
import { PlanCatalog } from "./PlanCatalog";
import { JoinLead } from "./ui/JoinCard";
import { JoinSteps } from "./ui/JoinSteps";

interface CatalogScreenProps {
  title: string;
  products: PlanProduct[];
  selectedId: string | null;
  onSelect: (product: PlanProduct) => void;
  /** Said above the list: what a renewal link filled in. */
  notice?: ReactNode;
}

const VAT_LINE = 'המחירים בשקלים חדשים וכוללים מע"מ.';

/** The first step: on a computer the introduction stands beside the list. */
export function CatalogScreen({ title, products, selectedId, onSelect, notice }: CatalogScreenProps) {
  return (
    <div className="flex flex-col gap-[18px] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-5">
      <div className="lg:col-start-2 lg:row-start-1">
        <JoinSteps steps={JOIN_STEPS} current={0} />
      </div>
      <div className="space-y-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <JoinLead title={title}>
          בוחרים מסלול, ממלאים את הסכם ההרשמה ועוברים לתשלום מאובטח. החשבונית מגיעה למייל, וקוד ההתחברות לאפליקציה מגיע
          בוואטסאפ.
        </JoinLead>
        <p className="hidden text-[13.5px] text-muted-foreground lg:block">{VAT_LINE}</p>
      </div>
      <div className="space-y-[18px] lg:col-start-2 lg:row-start-2">
        {notice}
        <PlanCatalog products={products} selectedId={selectedId} onSelect={onSelect} />
        <p className="text-[13.5px] text-muted-foreground lg:hidden">{VAT_LINE}</p>
      </div>
    </div>
  );
}
