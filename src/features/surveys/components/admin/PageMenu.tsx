"use client";

import type { ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";

import { TOP_BAR_BUTTON_CLASS } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** The "..." at the end of the top bar, for what a page offers rarely; `className` can keep it to a phone. */
export function PageMenu({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={cn(TOP_BAR_BUTTON_CLASS, "w-10 px-0 has-[>svg]:px-0 max-lg:size-11", className)} aria-label="עוד פעולות">
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}
