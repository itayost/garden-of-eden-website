"use client";

import Link from "next/link";
import { LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CARD_LINK_CLASS, StateChip } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { exercisesText, measuredText, weightRangeText } from "@/lib/equipment/equipment-list";
import type { EquipmentWithUsage } from "@/types/equipment";

/** A row's DOM id, for the way back from the form on a phone. */
export const equipmentRowId = (id: string) => `equipment-${id}`;

interface EquipmentTableProps {
  equipment: readonly EquipmentWithUsage[];
  openId: string | null;
  /** Null for staff who only look. */
  onOpen: ((id: string) => void) | null;
}

/** One row per machine, the active ones first; for an Admin a tap opens its form. */
export function EquipmentTable({ equipment, openId, onOpen }: EquipmentTableProps) {
  return (
    <Table className={LIST_TABLE_CLASS}>
      <TableHeader className="max-lg:sr-only">
        <TableRow>
          <TableHead>ציוד</TableHead>
          <TableHead className="hidden lg:table-cell">נמדד</TableHead>
          <TableHead>תרגילים</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {equipment.map((item) => (
          <TableRow key={item.id} id={equipmentRowId(item.id)} className={cn("relative", item.id === openId && "bg-chip")}>
            <TableCell className="whitespace-normal">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1">
                {onOpen ? (
                  <button
                    type="button"
                    onClick={() => onOpen(item.id)}
                    aria-label={`עריכת ${item.name_he}`}
                    // The ::after covers the whole row; the exercises link sits above it.
                    className="min-h-11 min-w-0 text-start leading-snug outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                  >
                    <NameLines item={item} />
                  </button>
                ) : (
                  <div className="min-w-0 leading-snug">
                    <NameLines item={item} />
                  </div>
                )}
                {!item.is_active && <StateChip>לא פעיל</StateChip>}
              </div>
            </TableCell>
            <TableCell className="hidden whitespace-normal leading-snug lg:table-cell">
              {measuredText(item)}
              <Muted>{weightRangeText(item)}</Muted>
            </TableCell>
            <TableCell className="max-lg:text-end">
              {item.exerciseCount === 0 ? (
                <NeedsLook>אין תרגילים</NeedsLook>
              ) : (
                <Link
                  href={`/admin/workouts/exercises?equipment=${item.id}`}
                  className={cn(CARD_LINK_CLASS, "relative z-[1]")}
                  aria-label={`${exercisesText(item.exerciseCount)} על ${item.name_he}`}
                >
                  {exercisesText(item.exerciseCount)}
                </Link>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function NameLines({ item }: { item: EquipmentWithUsage }) {
  return (
    <>
      <span className={cn("block break-words font-semibold", !item.is_active && "text-muted-foreground")}>{item.name_he}</span>
      <Muted>
        <bdi>{item.code}</bdi>
        <span className="lg:hidden"> · {measuredText(item)}</span>
      </Muted>
      <Muted className="line-clamp-2">{item.notes_he}</Muted>
    </>
  );
}

function Muted({ children, className }: { children: React.ReactNode; className?: string }) {
  if (!children) return null;
  return <span className={cn("block text-[13px] text-muted-foreground", className)}>{children}</span>;
}
