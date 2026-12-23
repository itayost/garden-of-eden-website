"use client";

import { ClipboardPaste, Download, MoreHorizontal, Plus, Settings2 } from "lucide-react";
import { TOP_BAR_BUTTON_CLASS, TOP_BAR_WIDE_CLASS, TopBarActions } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Lead } from "@/types/leads";
import { exportLeadsCsv } from "./export-leads";

interface LeadsTopBarProps {
  leads: readonly Lead[];
  onPaste: () => void;
  onCreate: () => void;
}

/** The page's buttons in the top bar; a phone keeps the new lead there and the rest in the "..." menu. */
export function LeadsTopBar({ leads, onPaste, onCreate }: LeadsTopBarProps) {
  return (
    <TopBarActions>
      <Button
        variant="outline"
        className={TOP_BAR_WIDE_CLASS}
        disabled={leads.length === 0}
        onClick={() => exportLeadsCsv(leads)}
      >
        <Download aria-hidden="true" />
        ייצוא
      </Button>
      <Button variant="outline" className={TOP_BAR_WIDE_CLASS} onClick={onPaste}>
        <ClipboardPaste aria-hidden="true" />
        הדבקת לידים
      </Button>
      <Button variant="brand" className={TOP_BAR_BUTTON_CLASS} aria-label="ליד חדש" onClick={onCreate}>
        <Plus aria-hidden="true" />
        <span>
          ליד<span className="max-lg:hidden"> חדש</span>
        </span>
      </Button>
    </TopBarActions>
  );
}

interface LeadsPhoneMenuProps {
  leads: readonly Lead[];
  onPaste: () => void;
  /** Left out for whoever may not manage the tabs. */
  onManageTabs?: () => void;
}

export function LeadsPhoneMenu({ leads, onPaste, onManageTabs }: LeadsPhoneMenuProps) {
  const rowClass = "min-h-11 rounded-lg";
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          aria-label="הדבקה, ייצוא וניהול טאבים"
          className="size-11 rounded-xl px-0 has-[>svg]:px-0 lg:hidden"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52 rounded-xl">
        <DropdownMenuItem className={rowClass} onSelect={onPaste}>
          <ClipboardPaste aria-hidden="true" />
          הדבקת לידים מגיליון
        </DropdownMenuItem>
        <DropdownMenuItem
          className={rowClass}
          disabled={leads.length === 0}
          onSelect={() => exportLeadsCsv(leads)}
        >
          <Download aria-hidden="true" />
          ייצוא ל-CSV ({leads.length})
        </DropdownMenuItem>
        {onManageTabs && (
          <DropdownMenuItem className={rowClass} onSelect={onManageTabs}>
            <Settings2 aria-hidden="true" />
            ניהול טאבים
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
