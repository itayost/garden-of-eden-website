import type { Metadata } from "next";
import { HubTabs } from "@/components/dashboard/HubTabs";
import { MentalRecordingsCard } from "@/components/dashboard/MentalRecordingsCard";

export const metadata: Metadata = {
  title: "הקלטות מנטל | Garden of Eden",
};

/** The mental session recordings as a tab of למידה. */
export default function MentalPage() {
  return (
    <div className="space-y-3">
      <HubTabs />
      <MentalRecordingsCard />
    </div>
  );
}
