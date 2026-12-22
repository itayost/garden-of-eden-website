import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function BookLoading() {
  return <PageSkeleton tabs={4} header={false} cards={[280, 72, 88, 88, 88]} />;
}
