"use client";

import { TrainerAssignmentSelect } from "@/components/admin/leads/TrainerAssignmentSelect";
import { TableCell, TableRow } from "@/components/ui/table";
import { LastTrainedCell, type LastTrainedData } from "@/features/absence/components/LastTrainedCell";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { RetentionCallButton } from "@/features/call-reminders/components/RetentionCallButton";
import { RetentionCallCell } from "@/features/call-reminders/components/RetentionCallCell";
import { DayNumber, StateChip } from "@/features/player-page/components/PlayerCard";
import type { RetentionNote } from "@/lib/actions/admin-retention";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import type { RetentionEntry } from "@/lib/arbox/retention";
import type { RetentionViewEntry } from "@/lib/arbox/retention-branches";
import { HEBREW_MONTHS } from "@/lib/constants/hebrew-months";
import { retentionNoteKey } from "@/lib/retention/note-key";
import { cn } from "@/lib/utils";
import { buildChurnedKey } from "@/lib/utils/churned-key";
import { shortDate } from "@/lib/utils/iso-date";
import type { NoteColor } from "@/lib/validations/churned-customers";
import { formatPhoneToLocal, normalizePhoneIL } from "@/lib/validations/common";
import { MoveToChurnedButton } from "./MoveToChurnedButton";
import { RetentionCard } from "./RetentionCard";
import { RetentionNoteCell } from "./RetentionNoteCell";
import { CARD_TRAINER_CLASS, ROW_TRAINER_CLASS } from "./retention-styles";

export const BRANCH_COLUMNS = [
  { key: "haifa", label: "חיפה" },
  { key: "kiryat", label: "קריות" },
] as const;

export const monthName = (monthKey: string) => HEBREW_MONTHS[Number(monthKey.split("-")[1]) - 1] ?? monthKey;

/** A month's count for one branch: 0 is shown, null (not assigned, nothing there) is a dash. */
const countLabel = (count: number | null | undefined) => count ?? "-";

interface ReportRowProps {
  entry: RetentionViewEntry;
  note: RetentionNote | null;
  reportMonth: string;
  monthKeys: readonly string[];
  trainers: TrainerOption[];
  movedKeys: ReadonlySet<string>;
  lastTrained: LastTrainedData | null;
  onSaveNote: (key: string, name: string, note: string, noteColor: NoteColor) => Promise<void>;
  onAssignTrainer: (key: string, name: string, trainerId: string | null) => Promise<void>;
  onMoveToChurned: (
    entry: RetentionEntry,
    note: string,
    noteColor: NoteColor,
    assignedTrainerId: string | null,
  ) => Promise<void>;
}

/** The row's note, trainer and move, the same in the table and on the card. */
function rowParts({ entry, note: record, trainers, movedKeys, onSaveNote, onAssignTrainer, onMoveToChurned }: ReportRowProps) {
  const key = retentionNoteKey(entry);
  const text = record?.note ?? "";
  const color: NoteColor = record?.note_color ?? "none";
  const trainerId = record?.assigned_trainer_id ?? null;
  return {
    hasNote: text !== "" || color !== "none",
    trainerName: trainers.find((t) => t.id === trainerId)?.full_name ?? null,
    note: (
      <RetentionNoteCell
        note={text}
        noteColor={color}
        updatedAt={record?.updated_at ?? null}
        onSave={(next, nextColor) => onSaveNote(key, entry.name, next, nextColor)}
      />
    ),
    trainer: (className: string) => (
      <TrainerAssignmentSelect
        trainers={trainers}
        value={trainerId}
        onChange={(id) => onAssignTrainer(key, entry.name, id)}
        triggerClassName={className}
        label={`מאמן משוייך ל${entry.name}`}
      />
    ),
    move: (
      <MoveToChurnedButton
        traineeName={entry.name}
        endDate={entry.end_date}
        alreadyMoved={movedKeys.has(buildChurnedKey(entry.name, entry.end_date))}
        onConfirm={() => onMoveToChurned(entry, text, color, trainerId)}
      />
    ),
  };
}

function CalendarChip({ entry }: { entry: RetentionViewEntry }) {
  if (entry.source !== "calendar") return null;
  return (
    <span title="מסלול בקריית אתא מהיומן, לא מ-Arbox">
      <StateChip>יומן</StateChip>
    </span>
  );
}

const phoneLabel = (phone: string | null) => (normalizePhoneIL(phone) ? formatPhoneToLocal(phone) : "אין טלפון");

function EndDay({ entry }: { entry: RetentionViewEntry }) {
  if (!entry.end_date) return <span className="text-muted-foreground">-</span>;
  return <DayNumber className="text-[25px]">{shortDate(entry.end_date)}</DayNumber>;
}

export function RetentionReportRow(props: ReportRowProps) {
  const { entry, monthKeys, lastTrained, reportMonth } = props;
  const parts = rowParts(props);
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell className="whitespace-normal leading-snug">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-bold">{entry.name}</span>
          <CalendarChip entry={entry} />
        </span>
        <span className="block text-[13px] tabular-nums text-muted-foreground">{phoneLabel(entry.phone)}</span>
      </TableCell>
      <TableCell>
        <EndDay entry={entry} />
      </TableCell>
      <TableCell>
        {normalizePhoneIL(entry.phone) && (
          <RetentionCallCell reportMonth={reportMonth} phone={entry.phone} traineeName={entry.name} />
        )}
      </TableCell>
      {lastTrained && (
        <TableCell>
          <LastTrainedCell profileId={entry.profile_id} data={lastTrained} />
        </TableCell>
      )}
      {monthKeys.flatMap((month, m) =>
        BRANCH_COLUMNS.map((branch, i) => (
          <TableCell
            key={`${month}-${branch.key}`}
            className={cn(
              "!px-1 text-center tabular-nums",
              i === 0 && "border-s border-forest/10",
              m === 0 && "bg-chip/40 font-bold",
            )}
          >
            {countLabel(entry.branch_attendance[branch.key][m])}
          </TableCell>
        )),
      )}
      <TableCell className="border-s border-forest/10">{parts.note}</TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5">
          {parts.trainer(ROW_TRAINER_CLASS)}
          {parts.move}
        </div>
      </TableCell>
    </TableRow>
  );
}

export function RetentionReportCard(props: ReportRowProps) {
  const { entry, monthKeys, lastTrained, reportMonth } = props;
  const parts = rowParts(props);
  const phone = normalizePhoneIL(entry.phone);
  return (
    <RetentionCard
      name={entry.name}
      under={<span className="tabular-nums">{phoneLabel(entry.phone)}</span>}
      ends={<EndDay entry={entry} />}
      facts={
        <>
          <CalendarChip entry={entry} />
          {lastTrained && (
            <span className="inline-flex items-baseline gap-1">
              אימון אחרון <LastTrainedCell profileId={entry.profile_id} data={lastTrained} inline />
            </span>
          )}
          {parts.trainerName && <span>מאמן: {parts.trainerName}</span>}
          <MonthCounts entry={entry} monthKeys={monthKeys} />
        </>
      }
      note={parts.hasNote ? parts.note : undefined}
      actions={
        phone ? (
          <>
            <CallLink
              variant="button"
              target={{ kind: "retention", reportMonth, phone }}
              phone={phone}
              contactName={entry.name}
              className="min-w-0 flex-1 bg-chip text-forest hover:bg-forest/10"
            />
            <RetentionCallButton reportMonth={reportMonth} phone={phone} traineeName={entry.name} className="flex-1" />
          </>
        ) : null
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

/** Trainings a month, the branches one under the other. */
function MonthCounts({ entry, monthKeys }: { entry: RetentionViewEntry; monthKeys: readonly string[] }) {
  return (
    <table className="w-full table-fixed rounded-xl bg-background text-center text-[13px]">
      <caption className="sr-only">אימונים בכל חודש</caption>
      <thead>
        <tr>
          <td className="w-14" />
          {monthKeys.map((month, i) => (
            <th key={month} scope="col" className={cn("pt-1.5 font-medium", i === 0 && "font-bold text-forest")}>
              {monthName(month)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {BRANCH_COLUMNS.map((branch) => (
          <tr key={branch.key} className="last:[&>*]:pb-1.5">
            <th scope="row" className="ps-3 text-start font-medium">
              {branch.label}
            </th>
            {monthKeys.map((month, m) => (
              <td key={month} className={cn("tabular-nums text-forest", m === 0 && "font-bold")}>
                {countLabel(entry.branch_attendance[branch.key][m])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
