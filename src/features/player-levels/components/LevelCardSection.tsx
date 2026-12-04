import { loadOwnLevel } from "../lib/queries/own-level";
import type { IsraelNow } from "@/lib/schedule/booking-rules";
import { LevelCard } from "./LevelCard";
import { LevelCardError } from "./LevelCardError";

/**
 * The dashboard's level card, read on its own so a slow or failed read never
 * holds up or breaks the rest of the page. Shows nothing before points start.
 */
export async function LevelCardSection({ traineeId, now }: { traineeId: string; now: IsraelNow }) {
  const level = await loadOwnLevel(traineeId, now);
  if (level.kind === "not_started") return null;
  if (level.kind === "failed") return <LevelCardError />;
  return <LevelCard view={level.view} traineeId={traineeId} />;
}
