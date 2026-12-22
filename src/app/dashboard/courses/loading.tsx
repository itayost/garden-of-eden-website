import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function CourseLoading() {
  return <PageSkeleton tabs={4} cards={[160, 160]} />;
}
