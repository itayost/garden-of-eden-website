import Link from "next/link";
import { ChipCount, FILTER_CHIP_ROW_CLASS, filterChipClass } from "@/components/admin/lists/FilterChips";

export const TEMPLATE_KINDS = {
  program: { label: "תוכניות", href: "/admin/workouts/templates" },
  session: { label: "אימונים", href: "/admin/workouts/templates?kind=session" },
  block: { label: "בלוקים", href: "/admin/workouts/templates?kind=block" },
} as const;
export type TemplateListKind = keyof typeof TEMPLATE_KINDS;

/** Which templates are listed: whole programs, single workouts or blocks. */
export function TemplateKindNav({ kind, counts }: { kind: TemplateListKind; counts: Readonly<Record<TemplateListKind, number>> }) {
  return (
    <nav aria-label="סוג התבנית" className={FILTER_CHIP_ROW_CLASS}>
      {(["program", "session", "block"] as const).map((key) => (
        <Link key={key} href={TEMPLATE_KINDS[key].href} aria-current={key === kind ? "page" : undefined} className={filterChipClass(key === kind)}>
          {TEMPLATE_KINDS[key].label}
          <ChipCount>{counts[key]}</ChipCount>
        </Link>
      ))}
    </nav>
  );
}
