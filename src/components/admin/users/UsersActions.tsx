"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Loader2, MoreHorizontal, RefreshCw, Upload, UserPlus } from "lucide-react";
import { TOP_BAR_WIDE_CLASS } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ProfileWithBranches } from "@/types/branches";
import { exportUsersCsv } from "./export-users";
import { useArboxSync } from "./useArboxSync";
import { UserImportDialog } from "./UserImportDialog";

/** The Arbox sync in the top bar, on a computer. On a phone it is in the "..." menu. */
export function ArboxSyncButton() {
  const { syncing, sync } = useArboxSync();
  return (
    <Button variant="outline" className={TOP_BAR_WIDE_CLASS} onClick={sync} disabled={syncing}>
      <SyncIcon syncing={syncing} />
      {syncing ? "מסנכרן..." : "סנכרון עם Arbox"}
    </Button>
  );
}

function SyncIcon({ syncing }: { syncing: boolean }) {
  return syncing ? (
    <Loader2 className="animate-spin" aria-hidden="true" />
  ) : (
    <RefreshCw aria-hidden="true" />
  );
}

interface UsersMenuProps {
  users: readonly ProfileWithBranches[];
  isAdmin: boolean;
  /** "bar" names what is inside on a wide screen; "phone" is an icon beside the filters, with the sync. */
  place: "bar" | "phone";
}

/** What is needed now and then: import, export, an account without a sale. */
export function UsersMenu({ users, isAdmin, place }: UsersMenuProps) {
  const [importing, setImporting] = useState(false);
  const { syncing, sync } = useArboxSync();
  const current = users.filter((user) => !user.deleted_at);
  const label = isAdmin ? "יבוא, ייצוא ויצירת משתמש" : "ייצוא ויצירת מתאמן";
  const phone = place === "phone";

  return (
    <>
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            aria-label={label}
            className={phone ? "h-11 w-11 rounded-xl px-0 has-[>svg]:px-0 lg:hidden" : TOP_BAR_WIDE_CLASS}
          >
            {phone && syncing ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <MoreHorizontal aria-hidden="true" />
            )}
            {!phone && <span className="hidden xl:inline">{label}</span>}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52 rounded-xl">
          {phone && (
            <MenuRow onSelect={sync} disabled={syncing}>
              <SyncIcon syncing={syncing} />
              סנכרון עם Arbox
            </MenuRow>
          )}
          {isAdmin && (
            <MenuRow onSelect={() => setImporting(true)}>
              <Upload aria-hidden="true" />
              יבוא מ-CSV
            </MenuRow>
          )}
          <MenuRow onSelect={() => exportUsersCsv(current)} disabled={current.length === 0}>
            <Download aria-hidden="true" />
            ייצוא ל-CSV ({current.length})
          </MenuRow>
          <MenuRow asChild>
            <Link href="/admin/users/create">
              <UserPlus aria-hidden="true" />
              {isAdmin ? "יצירת משתמש" : "יצירת מתאמן"}
            </Link>
          </MenuRow>
        </DropdownMenuContent>
      </DropdownMenu>
      {isAdmin && <UserImportDialog open={importing} onOpenChange={setImporting} />}
    </>
  );
}

function MenuRow({ className, ...props }: React.ComponentProps<typeof DropdownMenuItem>) {
  return <DropdownMenuItem className={cn("min-h-11 rounded-lg lg:min-h-9", className)} {...props} />;
}
