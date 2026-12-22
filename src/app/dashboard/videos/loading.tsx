import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function VideosLoading() {
  return <PageSkeleton tabs={4} cards={[120, 72, 220, 220]} />;
}
