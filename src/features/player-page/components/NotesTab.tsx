import { Suspense } from "react";
import { ReportStopCard } from "@/features/weekly-reports/components/admin/ReportStopCard";
import { TraineeOriginCard } from "@/features/lead-trainees/components/TraineeOriginCard";
import { loadPlayerNotes } from "../lib/load-notes";
import { CardSkeleton } from "./CardSkeleton";
import { CommunicationCard } from "./CommunicationCard";
import { NotesCard } from "./NotesCard";

interface NotesTabProps {
  traineeId: string;
  currentUserId: string;
  isAdmin: boolean;
}

/** The notes tab: what the coaches wrote, and beside it what was said with the family (first on a phone), whether they get the Weekly report, and the lead they came from. */
export function NotesTab(props: NotesTabProps) {
  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-5">
      <div className="order-1 lg:order-none">
        <Suspense fallback={<CardSkeleton title="הערות מאמנים" rows={6} />}>
          <LoadedNotes {...props} />
        </Suspense>
      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-5">
        <CommunicationCard {...props} />
        <div className="order-2 lg:order-none">
          <ReportStopCard traineeId={props.traineeId} />
        </div>
        {/* Last, and nothing in its place meanwhile: a trainee with no lead gets no card. */}
        <Suspense fallback={null}>
          <TraineeOriginCard traineeId={props.traineeId} className="order-3 lg:order-none" />
        </Suspense>
      </div>
    </div>
  );
}

async function LoadedNotes(props: NotesTabProps) {
  const { error, reports } = await loadPlayerNotes(props.traineeId);
  return <NotesCard {...props} reports={reports} error={error} />;
}
