import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function DashboardLoading() {
  return <PageSkeleton cards={[88, 300, 96, 96, 230]} grid={{ count: 4, height: 130 }} />;
}
