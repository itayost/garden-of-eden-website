"use client";

import { LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import type { BranchWithCount } from "@/features/branches/lib/actions/admin-branches";
import { cn } from "@/lib/utils";
import { formatPhoneToLocal } from "@/lib/validations/common";

/** A row's DOM id, for the way back from the form on a phone. */
export const branchRowId = (id: string) => `branch-${id}`;

interface BranchTableProps {
  branches: readonly BranchWithCount[];
  openId: string | null;
  reordering: boolean;
  onOpen: (id: string) => void;
  onMove: (index: number, step: -1 | 1) => void;
}

const usersText = (count: number) => (count === 1 ? "משתמש אחד" : `${count} משתמשים`);

function StateChips({ branch }: { branch: BranchWithCount }) {
  const chips = [branch.is_online && "אונליין", !branch.is_active && "לא פעיל"].filter((chip) => chip !== false);
  return chips.map((chip) => (
    <span key={chip} className="shrink-0 rounded-full bg-chip px-2.5 py-1 text-[13px] font-semibold leading-none ring-1 ring-forest/10">
      {chip}
    </span>
  ));
}

/** One row per branch, in the order staff see them everywhere; a tap opens its form. */
export function BranchTable({ branches, openId, reordering, onOpen, onMove }: BranchTableProps) {
  return (
    <Table className={LIST_TABLE_CLASS}>
      <TableHeader className="max-lg:sr-only">
        <TableRow>
          <TableHead>סניף</TableHead>
          <TableHead className="hidden lg:table-cell">טלפון מנהל הסניף</TableHead>
          <TableHead className="hidden lg:table-cell">מיקום ב-Arbox</TableHead>
          <TableHead className="w-24">סדר</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {branches.map((branch, index) => (
          <TableRow key={branch.id} id={branchRowId(branch.id)} className={cn("relative", branch.id === openId && "bg-chip")}>
            <TableCell className="whitespace-normal">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <button
                  type="button"
                  onClick={() => onOpen(branch.id)}
                  aria-label={`עריכת סניף ${branch.name_he}`}
                  // The ::after covers the whole row; the call link and the arrows sit above it.
                  className="min-h-11 text-start leading-snug outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                >
                  <span className={cn("block break-words font-semibold", !branch.is_active && "text-muted-foreground")}>{branch.name_he}</span>
                  <span className="block text-[13px] text-muted-foreground">{usersText(branch.memberCount)}</span>
                </button>
                <StateChips branch={branch} />
              </div>
            </TableCell>
            <TableCell className="hidden lg:table-cell">
              {branch.manager_phone && (
                <a
                  href={`tel:${branch.manager_phone}`}
                  dir="ltr"
                  className={cn(CARD_LINK_CLASS, "relative z-[1] tabular-nums")}
                  aria-label={`חיוג למנהל סניף ${branch.name_he}`}
                >
                  {formatPhoneToLocal(branch.manager_phone)}
                </a>
              )}
            </TableCell>
            <TableCell className="hidden whitespace-normal lg:table-cell">{branch.arbox_location_name}</TableCell>
            <TableCell>
              <span className="relative z-[1] flex">
                <MoveButtons
                  name={branch.name_he}
                  first={index === 0}
                  last={index === branches.length - 1}
                  busy={reordering}
                  onMove={(step) => onMove(index, step)}
                />
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
