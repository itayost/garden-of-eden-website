"use client";

import Link from "next/link";
import { TrainerAssignmentSelect } from "@/components/admin/leads/TrainerAssignmentSelect";
import { TableCell, TableRow } from "@/components/ui/table";
import { LastTrainedCell } from "@/features/absence/components/LastTrainedCell";
import { RetentionCallButton } from "@/features/call-reminders/components/RetentionCallButton";
import { buildChurnedKey } from "@/lib/utils/churned-key";
import type { NoteColor } from "@/lib/validations/churned-customers";
import { ContactButtons, ContactCell, EndingFlags, EndsCell, hasFlags, type EndingTabRow } from "./EndingSoonCells";
import type { EndingRowProps } from "./EndingSoonTab";
import { MoveToChurnedButton } from "./MoveToChurnedButton";
import { RetentionCard } from "./RetentionCard";
import { RetentionNoteCell } from "./RetentionNoteCell";
import { CARD_TRAINER_CLASS, ROW_TRAINER_CLASS } from "./retention-styles";

type RowProps = EndingRowProps & { readonly row: EndingTabRow };

/** The row's note, trainer and move, the same in the table and on the card. */
function rowParts({ row, trainers, movedKeys, onSaveNote, onAssignTrainer, onMoveToChurned }: RowProps) {
  const text = row.note?.note ?? "";
  const color: NoteColor = row.note?.note_color ?? "none";
  const trainerId = row.note?.assigned_trainer_id ?? null;
  return {
    hasNote: text !== "" || color !== "none",
    trainerName: trainers.find((t) => t.id === trainerId)?.full_name ?? null,
    note: (
      <RetentionNoteCell
        note={text}
        noteColor={color}
        updatedAt={row.note?.updated_at ?? null}
        onSave={(next, nextColor) => onSaveNote(row, next, nextColor)}
      />
    ),
    trainer: (className: string) => (
      <TrainerAssignmentSelect
        trainers={trainers}
        value={trainerId}
        onChange={(id) => onAssignTrainer(row, id)}
        triggerClassName={className}
        label={`מאמן משוייך ל${row.traineeName}`}
      />
    ),
    move: (
      <MoveToChurnedButton
        traineeName={row.moveAs.name}
        endDate={row.moveAs.endDate}
        alreadyMoved={movedKeys.has(buildChurnedKey(row.moveAs.name, row.moveAs.endDate))}
        onConfirm={() => onMoveToChurned(row, text, color, trainerId)}
      />
    ),
  };
}

function TraineeLink({ row }: { row: EndingTabRow }) {
  return (
    <Link
      href={`/admin/users/${row.profileId}`}
      className="rounded-sm font-bold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      {row.traineeName}
    </Link>
  );
}

function DocumentCall({ row, className }: { row: EndingTabRow; className?: string }) {
  return (
    <RetentionCallButton
      reportMonth={row.noteKey.reportMonth}
      phone={row.noteKey.phone}
      traineeName={row.traineeName}
      className={className}
    />
  );
}

export function EndingSoonRow(props: RowProps) {
  const { row, lastTrained } = props;
  const parts = rowParts(props);
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell className="whitespace-normal leading-snug">
        <TraineeLink row={row} />
        <span className="block text-[13px] text-muted-foreground">{row.planName}</span>
        {hasFlags(row) && (
          <span className="mt-1 flex flex-wrap gap-1">
            <EndingFlags row={row} />
          </span>
        )}
      </TableCell>
      <TableCell>
        <EndsCell row={row} />
      </TableCell>
      <TableCell>
        <ContactCell row={row} />
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5">
          <ContactButtons row={row} />
          <DocumentCall row={row} />
        </div>
      </TableCell>
      {lastTrained && (
        <TableCell>
          <LastTrainedCell profileId={row.profileId} data={lastTrained} />
        </TableCell>
      )}
      <TableCell>{parts.note}</TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5">
          {parts.trainer(ROW_TRAINER_CLASS)}
          {parts.move}
        </div>
      </TableCell>
    </TableRow>
  );
}

export function EndingSoonCard(props: RowProps) {
  const { row, lastTrained } = props;
  const parts = rowParts(props);
  return (
    <RetentionCard
      name={<TraineeLink row={row} />}
      under={row.planName}
      ends={<EndsCell row={row} className="text-end" />}
      facts={
        <>
          <EndingFlags row={row} />
          {lastTrained && (
            <span className="inline-flex items-baseline gap-1">
              אימון אחרון <LastTrainedCell profileId={row.profileId} data={lastTrained} inline />
            </span>
          )}
          {parts.trainerName && <span>מאמן: {parts.trainerName}</span>}
          {!row.contactPhone && <span>אין טלפון</span>}
        </>
      }
      note={parts.hasNote ? parts.note : undefined}
      actions={
        <>
          <ContactButtons row={row} named />
          <DocumentCall row={row} className="flex-1" />
        </>
      }
      more={
        <>
          {!parts.hasNote && parts.note}
          {parts.trainer(CARD_TRAINER_CLASS)}
          {parts.move}
        </>
      }
    />
  );
}
