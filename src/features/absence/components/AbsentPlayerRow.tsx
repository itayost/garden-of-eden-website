import Link from "next/link";
import { RetentionCard } from "@/components/admin/retention/RetentionCard";
import { TableCell, TableRow } from "@/components/ui/table";
import { branchNamesFor } from "@/features/branches/lib/branch-names";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { RetentionCallButton } from "@/features/call-reminders/components/RetentionCallButton";
import { RetentionCallCell } from "@/features/call-reminders/components/RetentionCallCell";
import { DayNumber, StateChip } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import { formatPhoneToLocal, normalizePhoneIL } from "@/lib/validations/common";
import type { BranchOption } from "@/types/branches";
import type { AbsentPlayer } from "../lib/rules";

interface AbsentRowProps {
  player: AbsentPlayer;
  /** The branches to name the player's by; null hides them. */
  branches: readonly BranchOption[] | null;
  reportMonth: string;
  onSaved: () => void;
}

function PlayerLink({ player }: { player: AbsentPlayer }) {
  return (
    <Link
      href={`/admin/users/${player.profileId}`}
      className="rounded-sm font-bold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      {player.name}
    </Link>
  );
}

function LastTraining({ player, className }: { player: AbsentPlayer; className?: string }) {
  return (
    <div className={cn("whitespace-nowrap leading-snug", className)}>
      <DayNumber className="text-[25px]">{shortDate(player.lastTrainedOn)}</DayNumber>
      <span className="block text-[13px] text-muted-foreground">לפני {player.daysAway} ימים</span>
    </div>
  );
}

function CallState({ player }: { player: AbsentPlayer }) {
  return player.calledOn === null ? (
    <StateChip tone="attention">ממתין לשיחה</StateChip>
  ) : (
    <StateChip>שיחה תועדה ב-{shortDate(player.calledOn)}</StateChip>
  );
}

const branchesOf = (player: AbsentPlayer, branches: readonly BranchOption[]) =>
  branchNamesFor(player.branchIds, branches).join(", ") || "-";

export function AbsentRow({ player, branches, reportMonth, onSaved }: AbsentRowProps) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell className="whitespace-normal leading-snug">
        <PlayerLink player={player} />
        <span className="block text-[13px] tabular-nums text-muted-foreground">{formatPhoneToLocal(player.phone)}</span>
      </TableCell>
      {branches && <TableCell className="whitespace-normal">{branchesOf(player, branches)}</TableCell>}
      <TableCell>
        <LastTraining player={player} />
      </TableCell>
      <TableCell>
        <CallState player={player} />
      </TableCell>
      <TableCell>
        <RetentionCallCell reportMonth={reportMonth} phone={player.phone} traineeName={player.name} onSaved={onSaved} />
      </TableCell>
    </TableRow>
  );
}

export function AbsentCard({ player, branches, reportMonth, onSaved }: AbsentRowProps) {
  const phone = normalizePhoneIL(player.phone);
  return (
    <RetentionCard
      name={<PlayerLink player={player} />}
      under={branches ? branchesOf(player, branches) : undefined}
      ends={<LastTraining player={player} className="text-end" />}
      facts={
        <>
          <CallState player={player} />
          <span className="tabular-nums">{phone ? formatPhoneToLocal(phone) : "אין טלפון"}</span>
        </>
      }
      actions={
        phone && (
          <>
            <CallLink
              variant="button"
              target={{ kind: "retention", reportMonth, phone }}
              phone={phone}
              contactName={player.name}
              className="min-w-0 flex-1 bg-chip text-forest hover:bg-forest/10"
            />
            <RetentionCallButton
              reportMonth={reportMonth}
              phone={phone}
              traineeName={player.name}
              onSaved={onSaved}
              className="flex-1"
            />
          </>
        )
      }
    />
  );
}
