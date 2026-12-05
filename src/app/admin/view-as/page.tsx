import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBranchScopeAction } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/supabase/current-user";
import { ViewAsPicker } from "@/features/view-as/components/ViewAsPicker";
import { pickerBranches, recentlyViewed } from "@/features/view-as/lib/queries";

export const metadata: Metadata = { title: "צפייה כשחקן | Garden of Eden" };

/** Pick a Trainee and see the trainee area as they do, read only. Every staff member, in their branches. */
export default async function ViewAsPage() {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "trainer")) redirect("/dashboard");

  const scope = await getBranchScopeAction();
  if ("error" in scope) redirect("/admin");

  const db = createAdminClient();
  const [branches, recent] = await Promise.all([
    pickerBranches(db, scope.data.scope),
    recentlyViewed(db, profile.id, scope.data.scope),
  ]);

  return <ViewAsPicker branches={branches} recent={recent} />;
}
