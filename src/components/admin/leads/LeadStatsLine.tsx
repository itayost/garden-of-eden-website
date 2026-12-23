import type { LeadTabStats } from "@/lib/leads/lead-list";

/** The tab in one line: what came this week, how much of it closes and what it brought. */
export function LeadStatsLine({ stats }: { stats: LeadTabStats }) {
  const strong = "font-bold tabular-nums text-foreground";
  return (
    <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
      <span>
        <strong className={strong}>{stats.newThisWeek}</strong> חדשים השבוע
      </span>
      <span className="h-3.5 w-px bg-forest/15" aria-hidden="true" />
      <span>
        בטאב: <strong className={strong}>{stats.conversion}%</strong> המרה,{" "}
        <strong className={strong}>₪{stats.revenue.toLocaleString("en-US")}</strong> הכנסות
      </span>
    </p>
  );
}
