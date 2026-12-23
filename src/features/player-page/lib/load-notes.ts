import "server-only";

import { cache } from "react";
import { getTraineeNotes } from "@/lib/actions/admin-user-notes";
import { writtenNotes } from "./notes";

/** What the coaches wrote in their shift reports, read once for the overview and the notes tab. */
export const loadPlayerNotes = cache(async (traineeId: string) => {
  const { error, data } = await getTraineeNotes(traineeId);
  return { error, reports: writtenNotes(data) };
});
