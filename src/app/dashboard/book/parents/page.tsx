import type { Metadata } from "next";
import { getBookTree } from "@/features/development-book/lib/actions";
import { ParentsPage } from "@/features/development-book/components/trainee/ParentsPage";
import { HubTabs } from "@/components/dashboard/HubTabs";

export const metadata: Metadata = {
  title: "להורים | ספר פיתוח שחקן | Garden of Eden",
};

// Force dynamic — depends on logged-in user profile (age group, position)
export const dynamic = "force-dynamic";

export default async function ParentsBookPage() {
  const { categories } = await getBookTree();

  return (
    <div className="space-y-4">
      <HubTabs />
      <ParentsPage categories={categories} />
    </div>
  );
}
