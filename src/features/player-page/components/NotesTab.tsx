import { Suspense } from "react";
import { loadPlayerNotes } from "../lib/load-notes";
import { CardSkeleton } from "./CardSkeleton";
import { CommunicationCard } from "./CommunicationCard";
import { NotesCard } from "./NotesCard";

interface NotesTabProps {
  traineeId: string;
  currentUserId: string;
  isAdmin: boolean;
}

/** The notes tab: what the coaches wrote, and beside it what was said with the family, first on a phone. */
export function NotesTab(props: NotesTabProps) {
  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-5">
      <div className="order-1 lg:order-none">
        <Suspense fallback={<CardSkeleton title="הערות מאמנים" rows={6} />}>
          <LoadedNotes {...props} />
        </Suspense>
      </div>
      <CommunicationCard {...props} />
    </div>
  );
}

async function LoadedNotes(props: NotesTabProps) {
  const { error, reports } = await loadPlayerNotes(props.traineeId);
  return <NotesCard {...props} reports={reports} error={error} />;
}
