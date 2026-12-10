/**
 * A trainee's track: whether they train at a physical branch, online, or both.
 *
 * The online track is a branch like any other (`branches.is_online`), so staff
 * scope, the users list and every branch-scoped surface already work for it.
 * What differs is what the trainee sees: an online-only trainee has no
 * assessments, rankings or booking. Every surface asks this one rule instead of
 * looking at branches itself.
 */

export type Track = "in_person" | "online" | "hybrid" | "none";

/** The part of a branch membership this rule reads. */
export interface TrackBranch {
  readonly isOnline: boolean;
}

export function trackOf(branches: readonly TrackBranch[]): Track {
  const online = branches.some((b) => b.isOnline);
  const physical = branches.some((b) => !b.isOnline);
  if (online && physical) return "hybrid";
  if (online) return "online";
  if (physical) return "in_person";
  return "none";
}

/**
 * Whether the in-person surfaces (assessments, rankings, levels, the daily
 * check-in, the weekly report card, clip upload) show. Only an online-only
 * trainee loses them; a trainee with no branch yet sees the app as before.
 */
export function isInPerson(track: Track): boolean {
  return track !== "online";
}

/** Whether the online surfaces (the intake questionnaire) show: an online or hybrid trainee. */
export function trainsOnline(track: Track): boolean {
  return track === "online" || track === "hybrid";
}
