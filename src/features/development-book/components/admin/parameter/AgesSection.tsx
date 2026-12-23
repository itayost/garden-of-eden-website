"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { filterChipClass } from "@/components/admin/lists/FilterChips";
import { MoveButtons } from "@/components/admin/lists/MoveButtons";
import { AreaField, TextField } from "@/components/admin/lists/TextFields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { moveOne } from "@/features/development-book/lib/book-tree";
import { emptyAge, type AgeRow } from "@/features/development-book/lib/parameter-form";
import { AGE_GROUPS, LEGACY_AGE_GROUP } from "@/lib/validations/book-parameter";

interface AgesSectionProps {
  unit: string;
  onUnit: (unit: string) => void;
  rows: AgeRow[];
  onChange: (rows: AgeRow[]) => void;
  disabled: boolean;
}

/** What the parameter asks of each age, one age open at a time. */
export function AgesSection({ unit, onUnit, rows, onChange, disabled }: AgesSectionProps) {
  const [openKey, setOpenKey] = useState<string | null>(rows[0]?.key ?? null);
  const add = () => {
    const row = emptyAge(crypto.randomUUID(), rows);
    onChange([...rows, row]);
    setOpenKey(row.key);
  };
  const change = (key: string, changes: Partial<AgeRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...changes } : row)));

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <h2 className="text-lg font-bold">לפי גיל</h2>
      <TextField
        id="age-unit"
        label="תווית מדד הגיל"
        placeholder='למשל: שניות, ס"מ'
        value={unit}
        onChange={onUnit}
        disabled={disabled}
        className="lg:max-w-80"
      />
      <ul className="-mx-4 lg:-mx-5">
        {rows.map((row, index) => (
          <li key={row.key} className="border-t border-forest/10">
            {row.key === openKey ? (
              <div className="space-y-4 bg-chip/60 p-4 lg:px-5 [&_input]:bg-white [&_textarea]:bg-white">
                <div className="flex items-start justify-between gap-2">
                  <div role="group" aria-label="קבוצת גיל" className="flex flex-wrap gap-1.5">
                    {/* The older "U15+" is offered only on a row that already has it. */}
                    {[...AGE_GROUPS, ...(row.age_group === LEGACY_AGE_GROUP ? [LEGACY_AGE_GROUP] : [])].map((group) => (
                      <button
                        key={group}
                        type="button"
                        dir="ltr"
                        aria-pressed={group === row.age_group}
                        onClick={() => change(row.key, { age_group: group })}
                        disabled={disabled}
                        className={filterChipClass(group === row.age_group)}
                      >
                        {group}
                      </button>
                    ))}
                  </div>
                  <Button type="button" variant="ghost" size="icon" className="max-lg:size-11" onClick={() => setOpenKey(null)} aria-label="סגירה">
                    <ChevronUp aria-hidden="true" />
                  </Button>
                </div>
                <AreaField id={`age-${row.key}-what`} label="מה" value={row.what_he} onChange={(what_he) => change(row.key, { what_he })} disabled={disabled} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id={`age-${row.key}-value`}
                    label="ערך המדד"
                    value={row.metric_value_he}
                    onChange={(metric_value_he) => change(row.key, { metric_value_he })}
                    disabled={disabled}
                  />
                  <AreaField
                    id={`age-${row.key}-recovery`}
                    label="התאוששות"
                    rows={1}
                    value={row.recovery_he}
                    onChange={(recovery_he) => change(row.key, { recovery_he })}
                    disabled={disabled}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Button
                    type="button"
                    variant="ghost"
                    size="tap"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onChange(rows.filter((other) => other.key !== row.key))}
                    disabled={disabled}
                  >
                    <Trash2 aria-hidden="true" />
                    הסרת קבוצת הגיל
                  </Button>
                  <span className="flex">
                    <MoveButtons
                      name={`קבוצת הגיל ${row.age_group}`}
                      first={index === 0}
                      last={index === rows.length - 1}
                      busy={disabled}
                      onMove={(step) => onChange(moveOne(rows, index, step))}
                    />
                  </span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                aria-expanded={false}
                onClick={() => setOpenKey(row.key)}
                className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-start leading-snug outline-none hover:bg-chip/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:px-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">
                    <bdi dir="ltr">{row.age_group}</bdi>
                  </span>
                  <span className="block break-words text-[13px] text-muted-foreground">
                    {[row.what_he, row.metric_value_he].filter(Boolean).join(" · ") || "עוד לא מולא"}
                  </span>
                </span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <Button type="button" variant="outline" size="tap" className="self-start" onClick={add} disabled={disabled}>
        <Plus aria-hidden="true" />
        הוספת קבוצת גיל
      </Button>
    </Card>
  );
}
