import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function RankingsLoading() {
  return <PageSkeleton tabs={3} cards={[150, 240, 280]} />;
}
