"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import { mergeActivity, type ActivityItem, type ActivityLine } from "../lib/activity";
import { getActivityAction } from "../lib/actions/activity";
import { byMonth } from "../lib/months";
import { DayNumber } from "./PlayerCard";

/** Rows each press of "עוד" adds. */
const MORE_ROWS = 20;

/** The history by month, and a button for what is older. */
export function ActivityList({ userId, first, total }: { userId: string; first: readonly ActivityItem[]; total: number }) {
  const [loaded, setLoaded] = useState<readonly ActivityItem[]>([]);
  const [loading, startLoading] = useTransition();
  const items = mergeActivity(first, loaded);
  const left = Math.max(0, total - items.length);

  const loadMore = () =>
    startLoading(async () => {
      try {
        const result = await getActivityAction(userId, items.length + MORE_ROWS);
        if ("error" in result) {
          toast.error(result.error);
          return;
        }
        setLoaded(result.data.items);
      } catch {
        toast.error("שגיאה בטעינת ההיסטוריה");
      }
    });

  return (
    <div className="space-y-4">
      {byMonth(items, (item) => item.day).map((month) => (
        <section key={month.key}>
          <h3 className="border-b border-forest/10 pb-1.5 text-[14.5px] font-bold">{month.label}</h3>
          <ul className="divide-y divide-forest/10">
            {month.items.map((item) => (
              <li key={item.id} className="flex gap-3 py-3">
                <DayNumber className="w-12 pt-0.5">{shortDate(item.day)}</DayNumber>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className={cn("text-[14.5px] font-semibold", item.danger && "text-destructive")}>{item.title}</p>
                  {item.detail && <p className="text-sm">{item.detail}</p>}
                  {item.lines.map((line) => (
                    <ChangeLine key={line.label} line={line} />
                  ))}
                  <p className="text-[13px] text-muted-foreground">{[item.by, item.time].filter(Boolean).join(", ")}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {left > 0 && (
        <Button variant="outline" className="h-11 w-full lg:h-10" onClick={loadMore} disabled={loading}>
          {loading ? "טוען..." : left === 1 ? "עוד פעולה אחת" : `עוד ${left} פעולות`}
        </Button>
      )}
    </div>
  );
}

function ChangeLine({ line }: { line: ActivityLine }) {
  return (
    <p className="text-sm [overflow-wrap:anywhere]">
      {line.label}:{" "}
      {line.before !== null && (
        <>
          <bdi className="text-muted-foreground">{line.before}</bdi>
          <span aria-hidden="true"> ← </span>
          <span className="sr-only"> הוחלף ל: </span>
        </>
      )}
      <bdi className="font-semibold">{line.after}</bdi>
    </p>
  );
}
