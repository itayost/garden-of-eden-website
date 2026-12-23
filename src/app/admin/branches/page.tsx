import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/lib/actions/shared";
import { listBranchesWithCountsAction } from "@/features/branches/lib/actions/admin-branches";
import { BranchesClient } from "@/features/branches/components/admin/BranchesClient";

export const metadata: Metadata = {
  title: "ניהול סניפים | Garden of Eden",
};

export default async function AdminBranchesPage() {
  const { error } = await verifyAdmin();
  if (error) redirect("/admin");

  const branches = await listBranchesWithCountsAction();

  return (
    <>
      <h1 className="sr-only">ניהול סניפים</h1>
      <BranchesClient initialBranches={branches} />
    </>
  );
}
