"use client";

import { useState } from "react";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { ListWithPanel } from "@/components/admin/lists/ListWithPanel";
import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { useEditPanel } from "@/hooks/useEditPanel";
import { cn } from "@/lib/utils";
import { drillCountLabel } from "../../lib/book-tree";
import { mappedDrillCount, metricNotes, type MapParameter, type MetricMapRow } from "../../lib/metric-map";
import { BookTabs } from "./BookTabs";
import { MetricMapForm } from "./MetricMapForm";

const rowId = (id: string) => `metric-${id}`;

/** Metric, its parameters, their drills: one line on a computer, stacked on a phone. */
const COLUMNS = "lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_110px] lg:items-center lg:gap-4";

interface MetricMapClientProps {
  rows: readonly MetricMapRow[];
  parameters: readonly MapParameter[];
}

/** The metric-to-book map in one list, the picked metric's parameters beside it. */
export function MetricMapClient({ rows, parameters }: MetricMapClientProps) {
  const [filter, setFilter] = useState<"all" | "look">("all");
  const { openId, open, close, onDirty, panel } = useEditPanel(rowId);
  const needLook = rows.filter((row) => metricNotes(row).length > 0);
  const shown = filter === "all" ? rows : needLook;
  const editing = rows.find((row) => row.metricKey === openId) ?? null;

  const list = (
    <div className="space-y-3">
      <FilterChips
        label="סינון המדדים"
        chips={[
          { key: "all", label: "הכל", count: rows.length },
          { key: "look", label: "דורשים טיפול", count: needLook.length },
        ]}
        picked={filter}
        onPick={setFilter}
      />
      <div className={LIST_CARD_CLASS}>
        <div className={cn("hidden px-4 py-3 text-[13px] text-muted-foreground", COLUMNS)} aria-hidden="true">
          <span>מדד</span>
          <span>פרמטרים מהספר</span>
          <span>תרגילים</span>
        </div>
        {shown.length === 0 && <p className={LIST_EMPTY_CLASS}>לכל המדדים יש פרמטרים עם תרגילים.</p>}
        <ul className="divide-y divide-forest/10 lg:border-t lg:border-forest/10">
          {shown.map((row) => (
            <li key={row.metricKey} id={rowId(row.metricKey)}>
              <button
                type="button"
                onClick={() => open(row.metricKey)}
                aria-pressed={row.metricKey === openId}
                className={cn(
                  "block min-h-14 w-full px-4 py-2.5 text-start text-[14.5px] leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  COLUMNS,
                  row.metricKey === openId ? "bg-chip" : "hover:bg-chip/40",
                )}
              >
                <span className="block font-bold">
                  {row.label} <span className="text-[13px] font-normal text-muted-foreground">{row.unit}</span>
                </span>
                <span className="block min-w-0">
                  <span className={cn("block break-words", row.parameters.length === 0 && "text-muted-foreground")}>
                    {row.parameters.map((parameter) => parameter.nameHe).join(", ") || "לא מופה"}
                  </span>
                  {metricNotes(row).map((note) => (
                    <NeedsLook key={note} className="flex">
                      {note}
                    </NeedsLook>
                  ))}
                </span>
                <span className="block text-[13px] text-muted-foreground lg:text-[14.5px] lg:text-foreground">
                  {drillCountLabel(mappedDrillCount(row)) ?? "0"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <BookTabs active="metrics" isAdmin />
        <p className="text-sm text-muted-foreground">
          הפרמטרים שמאמנים כל מדד. מכאן נבחרים התרגילים לדוח השבועי ולהצעות היעד.
        </p>
      </div>
      <ListWithPanel
        list={list}
        panelRef={panel}
        panel={
          editing && (
            <MetricMapForm key={editing.metricKey} row={editing} parameters={parameters} onDirty={onDirty} onClose={close} />
          )
        }
      />
    </div>
  );
}
