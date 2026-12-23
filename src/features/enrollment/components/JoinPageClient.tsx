"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { PlanProduct } from "@/types/plans";
import type { EnrollmentInput } from "@/lib/validations/enrollment";
import type { RenewalLocks } from "@/lib/plans/bound-renewal";
import type { PlanStart } from "@/lib/plans/plan-queue";
import type { LandingBranch } from "@/lib/branches/landing-branches";
import { branchTermsWithCatalog } from "../../../../content/terms";
import { trackPixel } from "@/features/meta-ads/lib/fbq";
import { startCheckoutAction } from "../lib/actions/start-checkout";
import { AlreadyRenewedNotice } from "./AlreadyRenewedNotice";
import { CatalogScreen } from "./CatalogScreen";
import { EnrollmentForm } from "./EnrollmentForm";
import { NoPlansNotice } from "./NoPlansNotice";
import { JoinLead } from "./ui/JoinCard";

interface JoinPageClientProps {
  /** The branch whose catalog this is; its תקנון is the one signed. */
  branch: Pick<LandingBranch, "key" | "nameHe">;
  products: PlanProduct[];
  initialProductId: string | null;
  renewalToken: string | null;
  prefill?: Partial<EnrollmentInput>;
  locks?: RenewalLocks;
  /** A renewal link for a Trainee with a Plan already waiting: warn first. */
  renewedUntil?: string | null;
  /** A renewal link: when a Plan bought now starts. */
  nextStart?: PlanStart;
}

function RenewalNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 rounded-[14px] border border-forest/12 bg-white px-3.5 py-3 text-[14.5px]">
      <RotateCcw className="mt-0.5 size-[19px] shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function JoinPageClient({
  branch,
  products,
  initialProductId,
  renewalToken,
  prefill,
  locks,
  renewedUntil = null,
  nextStart,
}: JoinPageClientProps) {
  // Paying twice for the same month is the usual mistake; buying ahead on
  // purpose stays one tap away.
  const [buyAnyway, setBuyAnyway] = useState(false);
  const [selected, setSelected] = useState<PlanProduct | null>(
    products.find((p) => p.id === initialProductId) ?? null,
  );
  // Arriving with a product (a landing-page card, a renewal link) opens the
  // form directly; the catalog only shows when there is nothing chosen yet
  // or the parent asks to change. A renewal link whose product is gone or
  // one-time (the intro pack) has no product and starts at the catalog.
  const [changing, setChanging] = useState(false);
  // What was typed before going back to the catalog, for the next plan's form.
  const [typed, setTyped] = useState<Partial<EnrollmentInput> | null>(null);
  const title = `הרשמה לסניף ${branch.nameHe}`;

  const choose = (product: PlanProduct) => {
    setSelected(product);
    setChanging(false);
    window.scrollTo(0, 0);
  };

  const changePlan = (values: Partial<EnrollmentInput>) => {
    setTyped(values);
    setChanging(true);
    window.scrollTo(0, 0);
  };

  // A full page load into the card page, so its enforced CSP applies; a
  // client-side navigation would keep this page's report-only policy.
  const handleSubmit = async (input: EnrollmentInput): Promise<{ error?: string }> => {
    const result = await startCheckoutAction(input);
    if ("payUrl" in result) {
      if (!renewalToken && selected) {
        trackPixel("InitiateCheckout", { currency: "ILS", value: selected.price_ils, content_ids: [selected.id], content_type: "product" });
      }
      window.location.assign(result.payUrl);
      return {};
    }
    return result;
  };

  const nothingToBuy = products.length === 0;
  if (nothingToBuy || (renewedUntil && !buyAnyway)) {
    return (
      <div className="mx-auto max-w-lg space-y-[18px]">
        <JoinLead title={title} />
        {nothingToBuy ? (
          <NoPlansNotice />
        ) : (
          <AlreadyRenewedNotice until={renewedUntil!} onBuyAnyway={() => setBuyAnyway(true)} />
        )}
      </div>
    );
  }

  if (selected && !changing) {
    return (
      <EnrollmentForm
        key={selected.id}
        product={selected}
        terms={branchTermsWithCatalog(branch.key, products)}
        prefill={typed ?? prefill}
        locks={locks}
        nextStart={nextStart}
        renewalToken={renewalToken ?? undefined}
        notice={
          renewalToken &&
          initialProductId !== null && (
            <RenewalNote>
              חידוש המסלול <strong className="font-bold">{selected.name_he}</strong>. הפרטים מולאו מההרשמה הקודמת; יש
              לאשר את ההצהרות ולחתום שוב.
            </RenewalNote>
          )
        }
        onChangePlan={changePlan}
        onSubmit={handleSubmit}
      />
    );
  }

  return (
    <CatalogScreen
      title={title}
      products={products}
      selectedId={selected?.id ?? null}
      onSelect={choose}
      notice={
        renewalToken &&
        initialProductId === null && (
          <RenewalNote>הפרטים מולאו מההרשמה הקודמת. בחרו את המסלול הבא, אשרו את ההצהרות וחתמו שוב.</RenewalNote>
        )
      }
    />
  );
}
