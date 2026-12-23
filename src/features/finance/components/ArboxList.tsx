import { LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { shortDate } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { shortDay } from "../lib/format";
import type { ArboxEntry } from "../lib/income";
import { SaleAmount } from "./SaleAmount";

/** The purchases paid in Arbox, which the income never counts. */
export function ArboxList({ entries }: { entries: readonly ArboxEntry[] }) {
  if (entries.length === 0) return <p className={LIST_EMPTY_CLASS}>אין רכישות Arbox בטווח הזה</p>;
  return (
    <>
      <p className="px-4 pb-3 text-sm text-muted-foreground max-lg:pt-3">
        נרכשו ושולמו ב-Arbox ונקלטו הלילה. הן לא נספרות בהכנסות; התאריך הוא יום הרכישה ב-Arbox.
      </p>
      <ul className="divide-y divide-forest/10 border-t border-forest/10">
        {entries.map((e) => {
          const importedOn = israelDateStr(e.paidAt);
          return (
            <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-[15px] font-bold">{e.childName}</p>
                <p className="text-[13px] text-muted-foreground">
                  {e.planName} · נרכש {shortDay(e.day)}
                  {importedOn !== e.day && ` · נקלט ${shortDate(importedOn)}`}
                </p>
              </div>
              <span className="shrink-0">
                {e.unknownAmount ? (
                  <StateChip tone="attention">סכום לא ידוע</StateChip>
                ) : (
                  <SaleAmount amount={e.amountIls} status={e.status} />
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
