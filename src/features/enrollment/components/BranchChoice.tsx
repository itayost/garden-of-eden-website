import Link from "next/link";
import { ChevronLeft, MapPin } from "lucide-react";
import { joinHref, type LandingBranch } from "@/lib/branches/landing-branches";
import { NoPlansNotice } from "./NoPlansNotice";

/**
 * /join reached with no branch named (an old link, the sitemap) while more
 * than one branch sells: the parent picks where the child trains.
 */
export function BranchChoice({ branches }: { branches: readonly LandingBranch[] }) {
  if (branches.length === 0) return <NoPlansNotice />;
  return (
    <ul className="divide-y divide-forest/12 overflow-hidden rounded-2xl border border-forest/12 bg-white">
      {branches.map((branch) => (
        <li key={branch.key}>
          <Link
            href={joinHref(branch.key)}
            className="flex min-h-[60px] items-center justify-between gap-3 px-4 text-[16.5px] font-bold transition-colors hover:bg-forest/[0.03]"
          >
            <span className="flex items-center gap-2.5">
              <MapPin className="size-5 text-muted-foreground" aria-hidden />
              סניף {branch.nameHe}
            </span>
            <ChevronLeft className="size-5 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
