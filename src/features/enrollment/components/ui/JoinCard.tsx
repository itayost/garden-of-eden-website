import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The white card every sign-up screen is built of. */
export function JoinCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-4 rounded-2xl border border-forest/12 bg-white p-4 lg:p-5", className)}>
      {children}
    </section>
  );
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-[17px] font-bold leading-snug">{children}</h2>;
}

/** A screen's title and the line under it. */
export function JoinLead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="space-y-2">
      <h1 className="text-balance text-2xl font-extrabold leading-tight lg:text-[32px]">{title}</h1>
      {children && <p className="text-pretty text-[14.5px] text-muted-foreground">{children}</p>}
    </header>
  );
}

export interface SummaryItem {
  label: string;
  value: ReactNode;
  /** The price, said large. */
  big?: boolean;
}

/** Name and value on one line each: what is bought, for whom, for how much. */
export function SummaryList({ items }: { items: readonly SummaryItem[] }) {
  return (
    <dl className="space-y-2">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-sm text-muted-foreground">{item.label}</dt>
          <dd className={cn("min-w-0 text-end", item.big ? "text-[26px] font-extrabold leading-tight" : "text-[15px] font-semibold")}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
