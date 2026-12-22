import { POSITION_LABELS_HE, type PlayerPosition } from "@/types/player-stats";
import { formatPhoneToLocal } from "@/lib/validations/common";

/** Up to two initials, for a player with no photo. */
export function initialsOf(name: string | null): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  return words.length === 1 ? words[0].slice(0, 2) : `${words[0][0]}${words[words.length - 1][0]}`;
}

interface IdentityInput {
  birthdate: string | null;
  position: string | null;
  club: string | null;
  phone: string | null;
  branchNames: readonly string[];
}

/** The parts of the line under the name, each left out when it is not known. */
export function identityParts({ birthdate, position, club, phone, branchNames }: IdentityInput) {
  const year = birthdate?.slice(0, 4);
  return {
    main: [
      year ? `שנתון ${year}` : null,
      position ? (POSITION_LABELS_HE[position as PlayerPosition] ?? null) : null,
      branchNames.length > 0 ? branchNames.join(", ") : null,
      club?.trim() || null,
    ].filter((part): part is string => part !== null),
    phone: phone ? formatPhoneToLocal(phone) : null,
  };
}
