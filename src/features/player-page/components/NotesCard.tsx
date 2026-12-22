"use client";

import { useState } from "react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { deleteTraineeNote, editTraineeNote } from "@/lib/actions/admin-user-notes";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import type { TraineeNote, TraineeReportNotes } from "@/lib/utils/trainee-notes";
import { byMonth, wholeMonths } from "../lib/months";
import { filterNotes, NOTE_LABELS, noteFilters, type NoteFilterKey } from "../lib/notes";
import { EntryEditor } from "./EntryEditor";
import { EntryMenu } from "./EntryMenu";
import { NoteLine } from "./NoteLine";
import { PlayerCard } from "./PlayerCard";

/** Reports the list opens with, and adds at each "חודשים קודמים"; always whole months. */
const REPORTS_AT_ONCE = 8;

interface NotesCardProps {
  traineeId: string;
  /** Newest first, each with something written. */
  reports: readonly TraineeReportNotes[];
  error: string | null;
  currentUserId: string;
  isAdmin: boolean;
}

interface OpenNote {
  report: TraineeReportNotes;
  note: TraineeNote;
}

const nameOf = ({ report, note }: OpenNote) => `${NOTE_LABELS[note.type]}, ${shortDate(report.reportDate)}`;

/** Everything the coaches wrote about the trainee in their shift reports, by month. */
export function NotesCard({ traineeId, reports, error, currentUserId, isAdmin }: NotesCardProps) {
  const [picked, setPicked] = useState<NoteFilterKey>("all");
  const [rows, setRows] = useState(REPORTS_AT_ONCE);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<OpenNote | null>(null);

  const filters = noteFilters(reports);
  // A filter whose last note was deleted is gone, so the list goes back to all.
  const filter = filters.some((f) => f.key === picked) ? picked : "all";
  const months = byMonth(filterNotes(reports, filter), (report) => report.reportDate);
  const visible = wholeMonths(months, rows);

  const save = async ({ report, note }: OpenNote, text: string) => {
    try {
      const result = await editTraineeNote(report.reportId, traineeId, note.type, text);
      if (result.error) {
        toast.error(result.error);
        return false;
      }
      toast.success("ההערה נשמרה");
      setEditing(null);
      return true;
    } catch {
      toast.error("שגיאה בשמירת ההערה");
      return false;
    }
  };

  return (
    <PlayerCard title="הערות מאמנים">
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : reports.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          המאמנים עוד לא כתבו עליו כלום. הערות מגיעות מדוח סוף האימון.
        </p>
      ) : (
        <div className="space-y-4">
          {filters.length > 0 && (
            <div role="group" aria-label="סינון הערות" className="flex flex-wrap gap-1.5 lg:gap-2">
              {filters.map(({ key, label, count }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === filter}
                  onClick={() => {
                    setPicked(key);
                    setRows(REPORTS_AT_ONCE);
                  }}
                  className={cn(
                    "inline-flex h-11 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[13.5px] outline-none ring-inset transition-colors hover:bg-chip/50 focus-visible:ring-[3px] focus-visible:ring-ring lg:h-9 lg:gap-1.5 lg:px-3 lg:text-sm",
                    key === filter ? "font-bold ring-2 ring-forest" : "font-medium ring-1 ring-forest/15",
                  )}
                >
                  {label}
                  <span className="text-[13px] font-medium text-muted-foreground">{count}</span>
                </button>
              ))}
            </div>
          )}

          {visible.map((month) => (
            <section key={month.key}>
              <h3 className="border-b border-forest/10 pb-1.5 text-[14.5px] font-bold">{month.label}</h3>
              <ul className="divide-y divide-forest/10">
                {month.items.map((report) => {
                  const mayChange = isAdmin || report.trainerId === currentUserId;
                  return (
                    <li key={report.reportId} className="space-y-0.5 py-3">
                      <p className="text-[13px] text-muted-foreground">
                        {report.trainerName} · {shortDate(report.reportDate)}
                      </p>
                      {report.notes.map((note) => {
                        const key = `${report.reportId}:${note.type}`;
                        const open = { report, note };
                        return editing === key ? (
                          <div key={key}>
                            <NoteLine note={{ ...note, details: null }} />
                            <EntryEditor
                              label={nameOf(open)}
                              initial={note.details ?? ""}
                              mayBeEmpty
                              onSave={(text) => save(open, text)}
                              onCancel={() => setEditing(null)}
                            />
                          </div>
                        ) : (
                          <div key={key} className="flex items-center gap-2.5">
                            <div className={cn("min-w-0 flex-1", !mayChange && "py-1")}>
                              <NoteLine note={note} />
                            </div>
                            {mayChange && (
                              <EntryMenu name={nameOf(open)} onEdit={() => setEditing(key)} onDelete={() => setDeleting(open)} />
                            )}
                          </div>
                        );
                      })}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {visible.length < months.length && (
            <Button variant="outline" className="h-11 w-full lg:h-10" onClick={() => setRows((n) => n + REPORTS_AT_ONCE)}>
              חודשים קודמים
            </Button>
          )}
        </div>
      )}
      {deleting && (
        <DeleteConfirmDialog
          title="מחיקת הערה"
          description={`ההערה "${NOTE_LABELS[deleting.note.type]}" תימחק גם מדוח סוף האימון של ${deleting.report.trainerName} מ-${shortDate(deleting.report.reportDate)}. אי אפשר לשחזר אותה.`}
          confirmLabel="מחיקה"
          successMessage="ההערה נמחקה"
          errorMessage="שגיאה במחיקת ההערה"
          onDelete={() => deleteTraineeNote(deleting.report.reportId, traineeId, deleting.note.type)}
          onClose={() => setDeleting(null)}
        />
      )}
    </PlayerCard>
  );
}
