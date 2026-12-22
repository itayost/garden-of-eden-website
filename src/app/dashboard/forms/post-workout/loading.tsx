import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function PostWorkoutFormLoading() {
  return <PageSkeleton back header={false} cards={[640]} />;
}
