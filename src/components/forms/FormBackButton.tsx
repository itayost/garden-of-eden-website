"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface FormBackButtonProps {
  href?: string;
  label?: string;
}

/**
 * Back navigation button for forms
 * Defaults to returning to /dashboard/forms
 */
export function FormBackButton({
  href = "/dashboard/forms",
  label = "חזרה לשאלונים",
}: FormBackButtonProps) {
  return (
    <div className="mb-3">
      <Link
        href={href}
        className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted-foreground transition-colors hover:text-forest"
      >
        <ArrowRight className="h-4 w-4" />
        {label}
      </Link>
    </div>
  );
}
