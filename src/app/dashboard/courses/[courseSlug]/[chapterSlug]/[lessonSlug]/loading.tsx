import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function LessonLoading() {
  return <PageSkeleton back header={false} cards={[200, 96, 160]} />;
}
