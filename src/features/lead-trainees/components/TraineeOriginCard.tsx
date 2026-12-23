import type { ReactNode } from "react";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TraineeOrigin } from "../lib/origin";
import { loadTraineeOrigins } from "../lib/queries";

interface TraineeOriginCardProps {
  readonly traineeId: string;
  readonly className?: string;
}

/**
 * The leads a trainee came from, on the trainee page, which checks the
 * caller's branches before it renders. No card for a trainee with no lead.
 */
export async function TraineeOriginCard({ traineeId, className }: TraineeOriginCardProps) {
  const origins = await readOrigins(traineeId);
  if (origins?.length === 0) return null;
  return (
    <PlayerCard title="מאיפה הגיע" className={className}>
      {origins === null ? (
        <p role="alert" className="text-sm text-destructive">
          לא הצלחנו לקרוא את הליד, רעננו את הדף
        </p>
      ) : (
        <ul className="-my-1 divide-y divide-forest/10">
          {origins.map((origin) => (
            <li key={origin.leadId} className="space-y-2 py-3">
              <p className="break-words text-[14.5px] font-semibold">{origin.name}</p>
              <OriginFacts origin={origin} />
            </li>
          ))}
        </ul>
      )}
    </PlayerCard>
  );
}

async function readOrigins(traineeId: string): Promise<TraineeOrigin[] | null> {
  try {
    return await loadTraineeOrigins(createAdminClient(), traineeId);
  } catch (error) {
    console.error("Trainee origin failed:", error);
    return null;
  }
}

function OriginFacts({ origin }: { origin: TraineeOrigin }) {
  const { from, day, registeredBefore, answers, handledBy } = origin;
  return (
    <dl className="space-y-1.5 text-sm">
      <Fact label="רשימת לידים">{from}</Fact>
      <Fact label="תאריך הליד">
        {day}
        {registeredBefore && <span className="block text-[13px] text-muted-foreground">היה רשום לפני הליד</span>}
      </Fact>
      {answers.length > 0 && <Fact label="ענה בשאלון">{answers.join(" · ")}</Fact>}
      {handledBy.length > 0 && <Fact label="טיפל בליד">{handledBy.join(", ")}</Fact>}
    </dl>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-end">{children}</dd>
    </div>
  );
}
