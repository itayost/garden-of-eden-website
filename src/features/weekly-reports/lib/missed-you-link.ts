export interface MissedYouLink {
  href: string;
  label: string;
}

/**
 * Where "התגעגענו" sends the Trainee back to training (owner, 2026-12-13): an
 * online-only Trainee to the workouts the coach built, anyone who books on the
 * site to the booking page, else nowhere.
 */
export function missedYouLink({ canBook, onlineOnly }: { canBook: boolean; onlineOnly: boolean }): MissedYouLink | null {
  if (onlineOnly) return { href: "/dashboard/workout", label: "לאימונים שלי" };
  if (canBook) return { href: "/dashboard/schedule", label: "לקביעת אימון" };
  return null;
}
