import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { TermsBody } from "@/features/enrollment/components/TermsSheet";
import { JoinFrame, termsHref } from "@/features/enrollment/components/JoinFrame";
import { JoinCard, JoinLead } from "@/features/enrollment/components/ui/JoinCard";
import { LANDING_BRANCHES, landingBranchByKey } from "@/lib/branches/landing-branches";
import { loadLandingCatalog } from "@/features/enrollment/lib/catalog";
import { branchTermsWithCatalog, termsFor } from "../../../../content/terms";

interface PageProps {
  searchParams: Promise<{ branch?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const branch = landingBranchByKey((await searchParams).branch);
  return { title: `${branch ? termsFor(branch.key).title : "תקנון"} | Garden of Eden` };
}

/** One branch's תקנון (?branch=), or the list of them. */
export default async function TermsPage({ searchParams }: PageProps) {
  const branch = landingBranchByKey((await searchParams).branch);
  const terms = branch ? branchTermsWithCatalog(branch.key, await loadLandingCatalog(branch.key)) : null;
  return (
    <JoinFrame branch={branch}>
      <article className="mx-auto max-w-3xl space-y-[18px]">
        {terms ? (
          <>
            <JoinLead title={terms.title} />
            <JoinCard>
              <TermsBody terms={terms} />
            </JoinCard>
          </>
        ) : (
          <>
            <JoinLead title="תקנון" />
            <ul className="divide-y divide-forest/12 overflow-hidden rounded-2xl border border-forest/12 bg-white">
              {LANDING_BRANCHES.map((b) => (
                <li key={b.key}>
                  <Link
                    href={termsHref(b)}
                    className="flex min-h-[60px] items-center justify-between gap-3 px-4 text-[16.5px] font-bold hover:bg-forest/[0.03]"
                  >
                    {termsFor(b.key).title}
                    <ChevronLeft className="size-5 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </article>
    </JoinFrame>
  );
}
