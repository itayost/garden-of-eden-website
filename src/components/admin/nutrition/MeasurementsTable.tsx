"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { softDeleteMeasurement } from "@/features/nutrition/lib/actions/soft-delete-measurement";
import type { NutritionMeasurementRow } from "@/features/nutrition/types";
import { EntryMenu } from "@/features/player-page/components/EntryMenu";
import { DayNumber, PlayerCard } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { shortDateIn } from "@/lib/utils/iso-date";
import { MeasurementForm } from "./MeasurementForm";

interface MeasurementsTableProps {
  userId: string;
  /** Newest first. */
  measurements: NutritionMeasurementRow[];
  dateOfBirth: string | null;
  today: string;
  /** Admins only. */
  canDelete: boolean;
}

type Row = NutritionMeasurementRow;

/** Each measured value, with the percentile that belongs beside it. */
const COLUMNS: readonly {
  key: "height_cm" | "weight_kg" | "bmi" | "body_fat_percentage";
  head: string;
  short: string;
  unit?: string;
  percentile?: "height_percentile" | "bmi_percentile";
}[] = [
  { key: "height_cm", head: 'גובה, ס"מ', short: "גובה", percentile: "height_percentile" },
  { key: "weight_kg", head: 'משקל, ק"ג', short: "משקל" },
  { key: "bmi", head: "BMI", short: "BMI", percentile: "bmi_percentile" },
  { key: "body_fat_percentage", head: "שומן", short: "שומן", unit: "%" },
];

/** The trainee's body measurements: a table on a computer, one block a day on a phone. */
export function MeasurementsTable({ userId, measurements, dateOfBirth, today, canDelete }: MeasurementsTableProps) {
  const [editing, setEditing] = useState<"new" | Row | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const existing = editing === "new" ? null : editing;
  const dayOf = (row: Row) => shortDateIn(row.measurement_date, today);

  const menu = (row: Row) => (
    <EntryMenu
      name={`מדידה, ${dayOf(row)}`}
      onEdit={() => setEditing(row)}
      onDelete={canDelete ? () => setDeleting(row) : undefined}
    />
  );

  return (
    <PlayerCard
      title={
        <>
          מדידות גוף{" "}
          {measurements.length > 0 && (
            <span className="font-medium text-muted-foreground tabular-nums">{measurements.length}</span>
          )}
        </>
      }
      end={
        <Button type="button" variant="outline" size="tap" className="font-bold lg:h-10" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          מדידה חדשה
        </Button>
      }
    >
      {measurements.length === 0 ? (
        <p className="text-sm text-muted-foreground">עוד לא נרשמו מדידות.</p>
      ) : (
        <>
          <div className="-mx-2 hidden lg:block">
            <Table className={cn(LIST_TABLE_CLASS, "[&_td]:h-[52px]")}>
              <TableHeader>
                <TableRow>
                  <TableHead>תאריך</TableHead>
                  <TableHead>גיל</TableHead>
                  {COLUMNS.map((column) => (
                    <TableHead key={column.key}>{column.head}</TableHead>
                  ))}
                  <TableHead>
                    <span className="sr-only">פעולות</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {measurements.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <DayNumber>{dayOf(row)}</DayNumber>
                    </TableCell>
                    <TableCell className="tabular-nums">{row.age ?? "-"}</TableCell>
                    {COLUMNS.map((column) => (
                      <TableCell key={column.key} className="tabular-nums">
                        {valueText(row, column)}
                        <Percentile row={row} column={column} className="ms-1.5" />
                      </TableCell>
                    ))}
                    <TableCell className="text-end">{menu(row)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="divide-y divide-forest/10 lg:hidden">
            {measurements.map((row) => (
              <li key={row.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <DayNumber>{dayOf(row)}</DayNumber>
                  <span className="flex-1 text-sm text-muted-foreground">{row.age !== null && `גיל ${row.age}`}</span>
                  {menu(row)}
                </div>
                <dl className="mt-1 grid grid-cols-4 gap-2">
                  {COLUMNS.map((column) => (
                    <div key={column.key}>
                      <dt className="text-[13px] text-muted-foreground">{column.short}</dt>
                      <dd className="text-[15px] font-bold tabular-nums">
                        {valueText(row, column)}
                        <Percentile row={row} column={column} className="block font-normal" />
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="text-[13.5px] text-muted-foreground">אחוז השומן נראה רק לצוות.</p>
        </>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-start">{existing ? "עריכת מדידה" : "מדידה חדשה"}</DialogTitle>
          </DialogHeader>
          {/* The key gives each row its own form values. */}
          <MeasurementForm
            key={existing?.id ?? "new"}
            userId={userId}
            existing={existing}
            dateOfBirth={dateOfBirth}
            onSuccess={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        </DialogContent>
      </Dialog>
      {deleting && (
        <DeleteConfirmDialog
          title="מחיקת מדידה"
          description={`המדידה מ-${dayOf(deleting)} תימחק. אי אפשר לשחזר.`}
          confirmLabel="מחיקה"
          successMessage="המדידה נמחקה"
          errorMessage="שגיאה במחיקת המדידה"
          onDelete={() => softDeleteMeasurement(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </PlayerCard>
  );
}

type Column = (typeof COLUMNS)[number];

const valueText = (row: Row, { key, unit = "" }: Column) => (row[key] === null ? "-" : `${row[key]}${unit}`);

function Percentile({ row, column, className }: { row: Row; column: Column; className: string }) {
  const value = column.percentile ? row[column.percentile] : null;
  if (value === null) return null;
  return <span className={cn("text-[13px] text-muted-foreground", className)}>אחוזון {value}</span>;
}
