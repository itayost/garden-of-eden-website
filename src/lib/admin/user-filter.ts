import { matchesBranchFilter } from "@/lib/admin/branch-filter";
import { matchesPositionFilter } from "@/lib/admin/position-filter";
import { formatPhoneToLocal } from "@/lib/validations/common";
import type { ProfileWithBranches } from "@/types/branches";

/** The value of a users-list filter that filters nothing. */
export const USER_FILTER_ALL = "all";

export interface UserFilters {
  search: string;
  /** A role, or "all". */
  role: string;
  /** "active", "inactive" or "all". */
  status: string;
  position: string;
  branch: string;
  /** Deleted users stay hidden unless asked for. */
  showDeleted: boolean;
}

/** The users the list shows: name or phone, then every picked filter. */
export function filterUsers(
  users: readonly ProfileWithBranches[],
  { search, role, status, position, branch, showDeleted }: UserFilters,
): ProfileWithBranches[] {
  const name = search.trim().toLowerCase();
  const phone = formatPhoneToLocal(search.trim());
  return users.filter((user) => {
    if (!showDeleted && user.deleted_at) return false;
    if (name) {
      const found =
        user.full_name?.toLowerCase().includes(name) || formatPhoneToLocal(user.phone).includes(phone);
      if (!found) return false;
    }
    if (role !== USER_FILTER_ALL && user.role !== role) return false;
    if (status !== USER_FILTER_ALL && Boolean(user.is_active) !== (status === "active")) return false;
    return matchesPositionFilter(user.position, position) && matchesBranchFilter(user.branchIds, branch);
  });
}
