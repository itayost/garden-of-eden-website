"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import { parseAsBoolean, parseAsString, useQueryState } from "nuqs";
import { FilterBar, type ListFilter } from "@/components/admin/lists/FilterBar";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { TablePagination } from "@/components/admin/TablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { CalendarGuestResults } from "@/features/training-history/components/CalendarGuestResults";
import { BRANCH_FILTER_ALL, buildBranchFilterOptions } from "@/lib/admin/branch-filter";
import { POSITION_FILTER_ALL, positionFilterOptions } from "@/lib/admin/position-filter";
import { filterUsers, USER_FILTER_ALL } from "@/lib/admin/user-filter";
import { weekTallyLabel } from "@/lib/schedule/training-week";
import { cn } from "@/lib/utils";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { NO_BRANCH_LABEL_HE, type BranchOption, type ProfileWithBranches } from "@/types/branches";
import { BulkBranchAssignBar } from "./BulkBranchAssignBar";
import { UsersMenu } from "./UsersActions";
import {
  getUserColumns,
  isStaff,
  PlanChip,
  roleLabel,
  sessionsLeftLabel,
  UserAvatar,
  UserName,
} from "./UserTableColumns";

const ROLE_OPTIONS = [
  { value: USER_FILTER_ALL, label: "כל התפקידים" },
  { value: "admin", label: "מנהל" },
  { value: "trainer", label: "מאמן" },
  { value: "trainee", label: "מתאמן" },
];

const STATUS_OPTIONS = [
  { value: USER_FILTER_ALL, label: "כל הסטטוסים" },
  { value: "active", label: "פעיל" },
  { value: "inactive", label: "לא פעיל" },
];

interface UserDataTableProps {
  data: ProfileWithBranches[];
  branches: BranchOption[];
  isAdmin: boolean;
  /** Filtering on one of these shows the "השבוע" column (online track). */
  onlineBranchIds: readonly string[];
}

/** Every user the caller may see: filters kept in the address, a table on a computer, rows on a phone. */
export function UserDataTable({ data, branches, isAdmin, onlineBranchIds }: UserDataTableProps) {
  const router = useRouter();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [role, setRole] = useQueryState("role", parseAsString.withDefault(USER_FILTER_ALL));
  const [status, setStatus] = useQueryState("status", parseAsString.withDefault(USER_FILTER_ALL));
  const [position, setPosition] = useQueryState("position", parseAsString.withDefault(POSITION_FILTER_ALL));
  const [branch, setBranch] = useQueryState("branch", parseAsString.withDefault(BRANCH_FILTER_ALL));
  const [showDeleted, setShowDeleted] = useQueryState("deleted", parseAsBoolean.withDefault(false));

  const showWeek = onlineBranchIds.includes(branch);
  const columns = useMemo(() => getUserColumns({ selectable: isAdmin, week: showWeek }), [isAdmin, showWeek]);
  const shown = useMemo(
    () => filterUsers(data, { search, role, status, position, branch, showDeleted }),
    [data, search, role, status, position, branch, showDeleted],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: shown,
    columns,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    enableRowSelection: isAdmin,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  // A row ticked before a filter change may no longer be on screen; the bulk
  // action only touches users the admin can currently see.
  const selectedUserIds = useMemo(() => {
    const visible = new Set(shown.map((user) => user.id));
    return Object.keys(rowSelection).filter((id) => rowSelection[id] && visible.has(id));
  }, [rowSelection, shown]);

  const roleFilter: ListFilter = {
    kind: "select",
    key: "role",
    label: "תפקיד",
    value: role,
    all: USER_FILTER_ALL,
    options: ROLE_OPTIONS,
    onChange: (value) => void setRole(value),
  };
  const deletedFilter: ListFilter = {
    kind: "toggle",
    key: "deleted",
    label: "הצג מחוקים",
    value: showDeleted,
    onChange: (value) => void setShowDeleted(value),
  };
  // A trainer's list holds live trainees only, so neither the role nor the deleted users.
  const filters: ListFilter[] = [
    ...(isAdmin ? [roleFilter] : []),
    {
      kind: "select",
      key: "status",
      label: "חשבון",
      value: status,
      all: USER_FILTER_ALL,
      options: STATUS_OPTIONS,
      onChange: (value) => void setStatus(value),
    },
    {
      kind: "select",
      key: "position",
      label: "עמדה",
      value: position,
      all: POSITION_FILTER_ALL,
      options: positionFilterOptions,
      onChange: (value) => void setPosition(value),
    },
    {
      kind: "select",
      key: "branch",
      label: "סניף",
      value: branch,
      all: BRANCH_FILTER_ALL,
      options: buildBranchFilterOptions(branches),
      onChange: (value) => void setBranch(value),
    },
    ...(isAdmin ? [deletedFilter] : []),
  ];

  const rows = table.getRowModel().rows;
  const countLabel = `${shown.length} ${isAdmin ? "משתמשים" : "מתאמנים"}`;

  return (
    <div className="space-y-3 lg:space-y-5">
      <FilterBar
        search={search}
        onSearchChange={(value) => void setSearch(value || null)}
        searchLabel="שם או טלפון"
        filters={filters}
        resultLabel={countLabel}
        after={<UsersMenu users={data} isAdmin={isAdmin} place="phone" />}
        className="max-lg:flex-nowrap"
      />
      <p className="text-sm text-muted-foreground lg:sr-only" aria-live="polite">
        {countLabel}
      </p>

      {isAdmin && (
        <BulkBranchAssignBar
          selectedUserIds={selectedUserIds}
          branches={branches}
          onDone={() => setRowSelection({})}
        />
      )}

      <div className={LIST_CARD_CLASS}>
        {rows.length === 0 ? (
          <p className={LIST_EMPTY_CLASS}>לא נמצאו משתמשים</p>
        ) : (
          <>
            <Table className={cn("hidden lg:table", LIST_TABLE_CLASS)}>
              <TableHeader>
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id}>
                    {group.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        aria-sort={
                          { asc: "ascending" as const, desc: "descending" as const }[
                            header.column.getIsSorted() as string
                          ]
                        }
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className="cursor-pointer data-[state=selected]:bg-chip"
                    onClick={() => router.push(`/admin/users/${row.original.id}`)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <ul className="divide-y divide-forest/10 lg:hidden">
              {rows.map((row) => (
                <li key={row.id}>
                  <UserRow user={row.original} showWeek={showWeek} />
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="border-t border-forest/10 px-2">
          <TablePagination table={table} showPageSize />
        </div>
      </div>

      <CalendarGuestResults query={search} />
    </div>
  );
}

function UserRow({ user, showWeek }: { user: ProfileWithBranches; showWeek: boolean }) {
  const details = [
    user.branchNames.length > 0 ? user.branchNames.join(", ") : NO_BRANCH_LABEL_HE,
    sessionsLeftLabel(user),
    showWeek && user.role === "trainee" ? `השבוע: ${weekTallyLabel(user.week)}` : null,
  ].filter(Boolean);
  return (
    <Link
      href={`/admin/users/${user.id}`}
      className="flex items-center gap-3 px-3.5 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <UserAvatar user={user} className="size-10" />
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block text-[15px]">
          <UserName user={user} />
        </span>
        {user.phone && (
          <span className="block text-[13px] tabular-nums text-muted-foreground">
            <bdi dir="ltr">{formatPhoneToLocal(user.phone)}</bdi>
          </span>
        )}
        <span className="block text-[13px] text-muted-foreground">{details.join(" · ")}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <PlanChip user={user} />
        {isStaff(user) && (
          <span className="inline-flex h-6 items-center rounded-full border border-forest/15 px-2.5 text-xs font-bold">
            {roleLabel(user.role)}
          </span>
        )}
        {!user.is_active && <StateChip tone="danger">לא פעיל</StateChip>}
      </span>
    </Link>
  );
}
