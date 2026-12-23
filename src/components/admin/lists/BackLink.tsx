import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** The way back above a page's title; a 44px target on a phone. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground lg:min-h-8"
    >
      <ArrowRight className="size-4" aria-hidden="true" />
      {children}
    </Link>
  );
}
