import Link from "next/link";
import type { TeamReportRow } from "../lib/rules/shift-reports";

/** Days worked and days reported per trainer, the most missing first. */
export function TeamReportsCard({ title, rows }: { title: string; rows: readonly TeamReportRow[] }) {
  const missing = rows.reduce((n, r) => n + r.shiftDays - r.reportedDays, 0);
  return (
    <section aria-labelledby="team-reports" className="flex flex-col gap-2.5">
      <h2 id="team-reports" className="text-[15px] font-bold">
        {title}
      </h2>
      <div className="rounded-2xl border border-forest/10 bg-card px-4 py-2">
        {rows.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">לא היו משמרות בשבעת הימים האחרונים.</p>
        ) : (
          <table className="w-full text-sm">
            <caption className="sr-only">ימי משמרת וימים עם דוח, שבעת הימים האחרונים</caption>
            <thead>
              <tr className="text-[13px] text-muted-foreground">
                <th scope="col" className="py-2 text-start font-medium">מאמן</th>
                <th scope="col" className="py-2 text-center font-medium">משמרות</th>
                <th scope="col" className="py-2 text-center font-medium">דוחות</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.trainerId} className="border-t">
                  <td className="py-2.5 font-medium [overflow-wrap:anywhere]">{r.name}</td>
                  <td className="py-2.5 text-center tabular-nums">{r.shiftDays}</td>
                  <td
                    className={
                      r.reportedDays < r.shiftDays
                        ? "py-2.5 text-center font-semibold tabular-nums text-destructive"
                        : "py-2.5 text-center tabular-nums"
                    }
                  >
                    {r.reportedDays}
                    {r.reportedDays < r.shiftDays && (
                      <span className="sr-only"> מתוך {r.shiftDays}, חסרים {r.shiftDays - r.reportedDays}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="px-1 text-[13px] leading-relaxed text-muted-foreground">
        {missing === 0
          ? "לכל המשמרות בשבעת הימים האחרונים יש דוח."
          : missing === 1
            ? "חסר דוח אחד בשבעת הימים האחרונים."
            : `חסרים ${missing} דוחות בשבעת הימים האחרונים.`}{" "}
        <Link href="/admin/shifts" className="inline-flex min-h-10 items-center font-semibold text-primary hover:underline">
          למשמרות
        </Link>
      </p>
    </section>
  );
}
