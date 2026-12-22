import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function NutritionFormLoading() {
  return <PageSkeleton back header={false} cards={[640]} />;
}
