"use client";

import Link from "next/link";
import { useState } from "react";
import { Banknote, Ellipsis, Eye, FileText, Loader2, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { StaffPaymentSheet } from "@/features/plans/components/staff/StaffPaymentSheet";
import { useStartViewAs } from "@/features/view-as/components/use-start-view-as";

interface PlayerActionsProps {
  traineeId: string;
  isAdmin: boolean;
  hasPlan: boolean;
  /** A deleted trainee has no trainee area to open. */
  canViewAs: boolean;
  guardian: { name: string | null; phone: string } | null;
}

/**
 * The page's actions: recording a payment leads. On a phone the parent's call
 * button sits beside it and the rest are in a menu.
 */
export function PlayerActions({ traineeId, isAdmin, hasPlan, canViewAs, guardian }: PlayerActionsProps) {
  const [payOpen, setPayOpen] = useState(false);
  const { pending, start } = useStartViewAs(traineeId);
  const reportHref = `/admin/reports/generate/${traineeId}`;
  const viewIcon = pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Eye aria-hidden="true" />;

  return (
    <div className="flex shrink-0 items-center gap-2">
      {canViewAs && (
        <Button variant="outline" size="tap" className="hidden lg:inline-flex" onClick={start} disabled={pending} aria-busy={pending}>
          {viewIcon}
          צפה כשחקן
        </Button>
      )}
      <Button variant="outline" size="tap" className="hidden lg:inline-flex" asChild data-testid="generate-report-link">
        <Link href={reportHref}>
          <FileText aria-hidden="true" />
          הפקת סיכום שחקן
        </Link>
      </Button>

      <Button variant="brand" size="tap" className="flex-1 lg:flex-none" onClick={() => setPayOpen(true)}>
        <Banknote aria-hidden="true" />
        {hasPlan ? "רישום תשלום / חידוש" : "רישום תשלום"}
      </Button>

      {guardian && (
        <Button variant="outline" size="tap" className="lg:hidden" asChild>
          <a href={`tel:${guardian.phone}`} aria-label={`התקשרות להורה${guardian.name ? `, ${guardian.name}` : ""}`}>
            <Phone aria-hidden="true" />
            להורה
          </a>
        </Button>
      )}
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="tap" className="w-11 px-0 has-[>svg]:px-0 lg:hidden" aria-label="עוד פעולות">
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          {canViewAs && (
            <DropdownMenuItem className="min-h-11" onSelect={start} disabled={pending}>
              {viewIcon}
              צפה כשחקן
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="min-h-11" asChild>
            <Link href={reportHref}>
              <FileText aria-hidden="true" />
              הפקת סיכום שחקן
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <StaffPaymentSheet traineeId={traineeId} isAdmin={isAdmin} open={payOpen} onOpenChange={setPayOpen} />
    </div>
  );
}
