import Link from "next/link";
import type { MatrixRow } from "../lib/rules/branch-signals";
import type { BranchColumn } from "../lib/types";

/** The admin's view of branch work: one row per kind of open work, a count per branch. */
export function SignalMatrixCard({
  branches,
  rows,
  partial,
}: {
  branches: readonly BranchColumn[];
  rows: readonly MatrixRow[];
  /** Some reads failed, so an empty table does not mean nothing is open. */
  partial: boolean;
}) {
  return (
    <section aria-labelledby="branch-matrix" className="flex flex-col gap-2.5">
      <h2 id="branch-matrix" className="text-[15px] font-bold">
        מה פתוח בסניפים
      </h2>
      <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-card px-4 py-2">
        {rows.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">
            {partial ? "חלק מהנתונים לא נטענו, אז ייתכן שיש עבודה פתוחה שלא מוצגת." : "אין עבודה פתוחה בסניפים."}
          </p>
        ) : (
          <table className="w-full text-sm">
            <caption className="sr-only">עבודה פתוחה לפי סניף</caption>
            <thead>
              <tr className="text-[13px] text-muted-foreground">
                <th scope="col" className="py-2 text-start font-medium">
                  <span className="sr-only">סוג</span>
                </th>
                {branches.map((b) => (
                  <th key={b.id} scope="col" className="px-2 py-2 text-center font-medium">
                    {b.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className="border-t">
                  <th scope="row" className="py-2.5 text-start font-normal">
                    <Link href={row.href} className="inline-flex min-h-9 items-center font-medium text-primary hover:underline">
                      {row.label}
                    </Link>
                    <span className="block text-[12.5px] text-muted-foreground">{row.note}</span>
                  </th>
                  {row.counts.map((count, i) => (
                    <td
                      key={branches[i]?.id ?? i}
                      className={
                        count === 0
                          ? "px-2 py-2.5 text-center tabular-nums text-muted-foreground"
                          : "px-2 py-2.5 text-center text-base font-semibold tabular-nums"
                      }
                    >
                      {count === 0 ? "-" : count}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
