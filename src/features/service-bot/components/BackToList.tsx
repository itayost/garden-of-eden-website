"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useInboxFilter } from "./useInboxFilter";

/** Back to the list as it was filtered; the list stands beside the conversation on a computer. */
export function BackToList() {
  const [filter] = useInboxFilter();
  return (
    <Link
      href={filter === "all" ? "/admin/whatsapp" : `/admin/whatsapp?show=${filter}`}
      aria-label="חזרה לרשימה"
      className="-ms-2 inline-flex size-11 shrink-0 items-center justify-center rounded-xl outline-none hover:bg-chip focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
    >
      <ArrowRight className="size-5" aria-hidden="true" />
    </Link>
  );
}
