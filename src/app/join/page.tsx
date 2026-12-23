import type { Metadata } from "next";
import { loadJoinCatalog } from "@/features/enrollment/lib/catalog";
import { JoinPageClient } from "@/features/enrollment/components/JoinPageClient";
import { JoinFrame } from "@/features/enrollment/components/JoinFrame";
import { BranchChoice } from "@/features/enrollment/components/BranchChoice";
import { loadRenewalPrefill } from "@/features/plans/lib/actions/renewal-prefill";
import { PaymentsClosedNotice } from "@/features/enrollment/components/PaymentsClosedNotice";
import { JoinLead } from "@/features/enrollment/components/ui/JoinCard";
import { MetaPixel } from "@/features/meta-ads/components/MetaPixel";
import { canPayOnline } from "@/lib/payments/online-payments";
import { landingBranchByKey, pickJoinBranch, type LandingBranch } from "@/lib/branches/landing-branches";

interface PageProps {
  searchParams: Promise<{ product?: string; renew?: string; branch?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const branch = landingBranchByKey((await searchParams).branch);
  return branch ? { title: `הרשמה לסניף ${branch.nameHe} | Garden of Eden` } : {};
}

const heading = (branch: LandingBranch | null) => (branch ? `הרשמה לסניף ${branch.nameHe}` : "הרשמה");

/**
 * The signup and payment page of every branch that sells in the app. The
 * branch comes from the link: a renewal names its Plan's, a landing-page card
 * its product's, and ?branch= the rest. A bare /join opens the only selling
 * branch, or asks which one.
 */
export default async function JoinPage({ searchParams }: PageProps) {
  const params = await searchParams;
  if (!(await canPayOnline())) {
    const requested = landingBranchByKey(params.branch);
    return (
      <JoinFrame branch={requested} narrow>
        <div className="space-y-[18px]">
          <JoinLead title={heading(requested)} />
          <PaymentsClosedNotice />
        </div>
      </JoinFrame>
    );
  }
  const [{ branches, catalogs }, renewal] = await Promise.all([
    loadJoinCatalog(),
    // An invalid token falls through to a normal, unprefilled page.
    params.renew ? loadRenewalPrefill(params.renew) : Promise.resolve(null),
  ]);
  const productBranch = params.product
    ? branches.find((b) => catalogs.get(b.id)?.some((p) => p.id === params.product))
    : undefined;
  const branch = pickJoinBranch(branches, {
    renewal: renewal?.branchIds ?? [],
    productBranchId: productBranch?.id ?? null,
    requestedKey: params.branch ?? null,
  });

  if (!branch) {
    const selling = branches.filter((b) => b.sells);
    return (
      <JoinFrame branch={null} narrow>
        <div className="space-y-[18px]">
          <JoinLead title={heading(null)}>{selling.length > 0 && "באיזה סניף החניך/ה מתאמן/ת?"}</JoinLead>
          <BranchChoice branches={selling} />
        </div>
        <MetaPixel />
      </JoinFrame>
    );
  }

  return (
    <JoinFrame branch={branch}>
      <JoinPageClient
        key={branch.key}
        branch={{ key: branch.key, nameHe: branch.nameHe }}
        products={catalogs.get(branch.id) ?? []}
        initialProductId={renewal?.productId ?? params.product ?? null}
        renewalToken={renewal ? (params.renew ?? null) : null}
        prefill={renewal?.prefill}
        locks={renewal?.locks}
        renewedUntil={renewal?.renewedUntil ?? null}
        nextStart={renewal?.nextStart}
      />
      <MetaPixel />
    </JoinFrame>
  );
}
