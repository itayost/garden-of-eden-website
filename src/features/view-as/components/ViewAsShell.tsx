import type { CSSProperties } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadAllBranches, loadBranchIdsByProfile } from "@/features/branches/lib/memberships";
import { resolveAgeGroup } from "@/lib/age-group-override";
import { firstNameOf } from "@/lib/utils/profile";
import type { ViewAs } from "../lib/session";
import { ViewAsBanner } from "./ViewAsBanner";
import { ViewAsProvider } from "./ViewAsContext";

const BAR_STYLE = { "--view-as-bar": "3.5rem" } as CSSProperties;

/**
 * Wraps the trainee area while a staff member views it as a player: the
 * banner on top, a lime frame around the page so no screen passes for the
 * staff member's own, and the read-only flag for client code. Renders the
 * children untouched when no view is open.
 */
export async function ViewAsShell({ viewAs, children }: { viewAs: ViewAs | null; children: React.ReactNode }) {
  if (!viewAs) return <>{children}</>;

  const { trainee } = viewAs;
  const db = createAdminClient();
  const [memberships, branches] = await Promise.all([
    loadBranchIdsByProfile(db, [trainee.id]),
    loadAllBranches(db),
  ]);
  const branchNames = (memberships.get(trainee.id) ?? [])
    .map((id) => branches.find((b) => b.id === id)?.name_he)
    .filter(Boolean);
  const ageGroup = resolveAgeGroup(trainee)?.label;
  const details = [branchNames.join(", "), ageGroup].filter(Boolean).join(" · ");
  const firstName = firstNameOf(trainee.full_name);

  return (
    <ViewAsProvider value={{ viewing: true, firstName }}>
      <div data-view-as="" style={BAR_STYLE} className="pt-14">
        <ViewAsBanner
          name={trainee.full_name || "שחקן"}
          firstName={firstName}
          details={details}
          expiresAt={viewAs.expiresAt}
        />
        {children}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-0 top-14 z-[55] ring-[3px] ring-inset ring-brand-lime"
        />
      </div>
    </ViewAsProvider>
  );
}
