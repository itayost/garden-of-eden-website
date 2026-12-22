import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function WorkoutLoading() {
  return <PageSkeleton tabs={2} cards={[112, 112, 112, 112]} />;
}
