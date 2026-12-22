import { PageSkeleton } from "@/components/dashboard/page-skeleton";

export default function MentalQuestionnaireLoading() {
  return <PageSkeleton back header={false} cards={[600]} />;
}
