"use client";

import type { Column, ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { initialsOf } from "@/features/player-page/lib/identity";
import { weekTallyLabel } from "@/lib/schedule/training-week";
import { cn } from "@/lib/utils";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { NO_BRANCH_LABEL_HE, type ProfileWithBranches } from "@/types/branches";
import { PLAN_STATUS_LABELS_HE, type PlanStatus } from "@/types/plans";

const ROLE_LABELS_HE: Record<string, string> = { admin: "מנהל", trainer: "מאמן" };

/** A missing role reads as trainee, the column default. */
export const roleLabel = (role: string | null) => ROLE_LABELS_HE[role ?? ""] ?? "מתאמן";

export const isStaff = (user: ProfileWithBranches) => user.role === "admin" || user.role === "trainer";

/** The plan to show; endsOn is empty for the medical-only marker, which is no plan. */
const planOf = (user: ProfileWithBranches) => (user.planBadge?.endsOn ? user.planBadge : null);

const PLAN_TONE: Partial<Record<PlanStatus, "attention" | "danger">> = {
  ending_soon: "attention",
  expired: "danger",
};

/** Only a plan that needs a look is a chip. */
export function PlanChip({ user }: { user: ProfileWithBranches }) {
  const plan = planOf(user);
  const tone = plan && PLAN_TONE[plan.status];
  return tone ? <StateChip tone={tone}>{PLAN_STATUS_LABELS_HE[plan.status]}</StateChip> : null;
}

/** "5 נותרו" for a Card; nothing for a plan with no session count. */
export function sessionsLeftLabel(user: ProfileWithBranches): string | null {
  const left = planOf(user)?.sessionsLeft;
  if (left === null || left === undefined) return null;
  return left === 1 ? "אימון אחד נותר" : `${left} נותרו`;
}

export function UserAvatar({ user, className }: { user: ProfileWithBranches; className?: string }) {
  return (
    <Avatar className={cn("size-[38px] shrink-0", className)}>
      <AvatarImage src={user.avatar_url || undefined} alt="" className="object-cover object-top" />
      <AvatarFallback className="bg-chip text-xs font-bold">{initialsOf(user.full_name)}</AvatarFallback>
    </Avatar>
  );
}

export function UserName({ user }: { user: ProfileWithBranches }) {
  return (
    <span className={cn("font-bold", user.deleted_at && "font-medium text-muted-foreground line-through")}>
      {user.full_name || "לא צוין"}
    </span>
  );
}

function SortHeader({ column, children }: { column: Column<ProfileWithBranches>; children: React.ReactNode }) {
  const sorted = column.getIsSorted();
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={() => column.toggleSorting(sorted === "asc")}
      className={cn(
        "-mx-2 inline-flex h-9 items-center gap-1.5 rounded-lg px-2 outline-none hover:bg-chip/60 focus-visible:ring-[3px] focus-visible:ring-ring",
        sorted && "font-bold text-foreground",
      )}
    >
      {children}
      <Icon className="size-3.5" aria-hidden="true" />
    </button>
  );
}

const selectColumn: ColumnDef<ProfileWithBranches> = {
  id: "select",
  header: ({ table }) => (
    <Checkbox
      className="size-[18px] bg-card"
      checked={table.getIsAllPageRowsSelected()}
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
      aria-label="בחר את כל השורות בעמוד"
      onClick={(e) => e.stopPropagation()}
    />
  ),
  cell: ({ row }) => (
    <Checkbox
      className="size-[18px] bg-card"
      checked={row.getIsSelected()}
      onCheckedChange={(value) => row.toggleSelected(value === true)}
      aria-label="בחר שורה"
      onClick={(e) => e.stopPropagation()}
    />
  ),
  enableSorting: false,
};

const baseColumns: ColumnDef<ProfileWithBranches>[] = [
  {
    accessorKey: "full_name",
    header: ({ column }) => <SortHeader column={column}>שם</SortHeader>,
    cell: ({ row: { original: user } }) => (
      <div className="flex items-center gap-3">
        <UserAvatar user={user} />
        <div className="min-w-0 leading-snug">
          <Link
            href={`/admin/users/${user.id}`}
            onClick={(e) => e.stopPropagation()}
            className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            <UserName user={user} />
          </Link>
          {user.phone && (
            <span className="block text-[13px] tabular-nums text-muted-foreground">
              <bdi dir="ltr">{formatPhoneToLocal(user.phone)}</bdi>
            </span>
          )}
        </div>
      </div>
    ),
  },
  {
    id: "branches",
    header: "סניף",
    cell: ({ row: { original: user } }) =>
      user.branchNames.length === 0 ? (
        <span className="text-muted-foreground">{NO_BRANCH_LABEL_HE}</span>
      ) : (
        user.branchNames.join(", ")
      ),
    enableSorting: false,
  },
  {
    id: "plan",
    header: "מסלול",
    cell: ({ row: { original: user } }) => {
      const plan = planOf(user);
      if (!plan) return <span className="text-muted-foreground">{isStaff(user) ? "-" : "אין מסלול"}</span>;
      const left = sessionsLeftLabel(user);
      return (
        <div className="flex items-center gap-2.5">
          {PLAN_TONE[plan.status] ? <PlanChip user={user} /> : <span>{PLAN_STATUS_LABELS_HE[plan.status]}</span>}
          {left && <span className="text-[13px] tabular-nums text-muted-foreground">{left}</span>}
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "role",
    header: ({ column }) => <SortHeader column={column}>תפקיד</SortHeader>,
    cell: ({ row: { original: user } }) => (
      <span className={isStaff(user) ? "font-bold" : undefined}>{roleLabel(user.role)}</span>
    ),
  },
  {
    accessorKey: "is_active",
    header: ({ column }) => <SortHeader column={column}>חשבון</SortHeader>,
    cell: ({ row: { original: user } }) =>
      user.is_active ? (
        <span className="text-muted-foreground">פעיל</span>
      ) : (
        <StateChip tone="danger">לא פעיל</StateChip>
      ),
  },
];

/** This week's sessions done out of built, for a trainee of an online branch (online track). */
const weekColumn: ColumnDef<ProfileWithBranches> = {
  id: "week",
  header: "השבוע",
  cell: ({ row: { original: user } }) => (
    <span className={cn("tabular-nums", !user.week?.built && "text-muted-foreground")}>{weekTallyLabel(user.week)}</span>
  ),
  enableSorting: false,
};

/**
 * The row-selection column is admin-only: it feeds the bulk branch assign bar.
 * The week column shows while the list is filtered on an online branch.
 */
export function getUserColumns({
  selectable,
  week = false,
}: {
  selectable: boolean;
  week?: boolean;
}): ColumnDef<ProfileWithBranches>[] {
  return [...(selectable ? [selectColumn] : []), ...baseColumns, ...(week ? [weekColumn] : [])];
}
