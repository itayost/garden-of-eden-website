"use client";

import { Clock, Infinity as InfinityIcon, List, Repeat2, RotateCw, Timer, type LucideIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BLOCK_TYPE_KEYS, BLOCK_TYPES, type BlockType } from "@/lib/workouts/blocks";

const ICONS: Record<BlockType, LucideIcon> = {
  regular: List,
  superset: Repeat2,
  circuit: RotateCw,
  interval: Timer,
  amrap: InfinityIcon,
  emom: Clock,
};

/** The six kinds of block, each with what it means; for a new block and for changing one. */
export function BlockTypeMenu({ onPick, children }: { onPick: (type: BlockType) => void; children: React.ReactNode }) {
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72 rounded-xl">
        {BLOCK_TYPE_KEYS.map((type) => {
          const Icon = ICONS[type];
          return (
            <DropdownMenuItem key={type} onSelect={() => onPick(type)} className="min-h-13 gap-3 rounded-lg px-3">
              <Icon className="size-4.5" />
              <span className="flex flex-col">
                <span className="font-semibold">{BLOCK_TYPES[type].label}</span>
                <span className="text-[13px] text-muted-foreground">{BLOCK_TYPES[type].about}</span>
              </span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
