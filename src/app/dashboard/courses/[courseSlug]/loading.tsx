import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function CourseLoading() {
  return <PageSkeleton header={false} cards={[150, 110, 96, 72, 72, 72]} />;
}
