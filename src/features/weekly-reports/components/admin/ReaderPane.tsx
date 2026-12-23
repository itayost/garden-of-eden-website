"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePhonePanel } from "@/hooks/usePhonePanel";
import { cn } from "@/lib/utils";
import { queueRowId } from "./row-id";

interface ReaderPaneProps {
  /** The open report, or null while none is. */
  reportId: string | null;
  /** The queue without the open report. */
  closeHref: string;
  /** The reader, or what a computer shows before a report is picked. */
  children: React.ReactNode;
}

/** The queue's second column: beside the list on a computer, in its place on a phone. */
export function ReaderPane({ reportId, closeHref, children }: ReaderPaneProps) {
  const panel = usePhonePanel(reportId, queueRowId);
  return (
    <div
      ref={panel}
      className={cn("min-w-0 scroll-mt-16 lg:sticky lg:top-[4.5rem]", reportId === null && "max-lg:hidden")}
    >
      {reportId !== null && (
        <Link
          href={closeHref}
          replace
          scroll={false}
          className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          חזרה לרשימה
        </Link>
      )}
      {children}
    </div>
  );
}
