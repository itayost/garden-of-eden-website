"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryState, parseAsString } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableToolbar, ToolbarSelect } from "@/components/admin/TableToolbar";
import { RetentionCallCell } from "@/features/call-reminders/components/RetentionCallCell";
import { RECENT_WINDOW_DAYS } from "@/lib/attendance/recent";
import { reportMonthOf } from "@/lib/retention/note-key";
import { shortDate } from "@/lib/utils/iso-date";
import type { CallerAbsence } from "../lib/caller";
import { ABSENT_AFTER_DAYS, ABSENT_SEARCH_PARAM, type AbsentPlayer } from "../lib/rules";

const FILTERS = [
  { value: "waiting", label: "ממתינים לשיחה" },
  { value: "all", label: "הכול" },
] as const;

type Filter = (typeof FILTERS)[number]["value"];

export const ABSENCE_RULE_TEXT = `שחקנים שהתאמנו ב-${RECENT_WINDOW_DAYS} הימים האחרונים ולא התאמנו ${ABSENT_AFTER_DAYS} יום, ביומן או ב-Arbox, בלי אימון שמור ובלי הקפאה. תיעוד שיחה אחרי האימון האחרון מוריד את השחקן מהמשימות בלוח. שום הודעה לא נשלחת לשחקן.`;

interface AbsentPlayersTabProps {
  readonly data: CallerAbsence | null;
  readonly error: string | null;
}

/** "לא מגיעים": players away two weeks, to call and document. */
export function AbsentPlayersTab({ data, error }: AbsentPlayersTabProps) {
  const router = useRouter();
  const [search, setSearch] = useQueryState(ABSENT_SEARCH_PARAM, parseAsString.withDefault(""));
  const [filter, setFilter] = useState<Filter>("waiting");

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (data?.players ?? []).filter(
      (p) => (filter === "all" || p.calledOn === null) && (!needle || p.name.toLowerCase().includes(needle)),
    );
  }, [data, search, filter]);

  if (error || !data) {
    return (
      <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-6 text-destructive">
        {error ?? "לא הצלחנו לטעון את השחקנים שלא מגיעים"}
      </div>
    );
  }

  const waiting = data.players.filter((p) => p.calledOn === null).length;
  const reportMonth = reportMonthOf(data.today);

  return (
    <div className="space-y-4">
      <TableToolbar
        searchValue={search}
        onSearchChange={(value) => setSearch(value || null)}
        searchPlaceholder="חיפוש לפי שם..."
        filters={
          <ToolbarSelect
            value={filter}
            onValueChange={(value) => setFilter(FILTERS.find((f) => f.value === value)?.value ?? "waiting")}
            options={FILTERS.map((f) => ({
              value: f.value,
              label: `${f.label} (${f.value === "all" ? data.players.length : waiting})`,
            }))}
            placeholder="סינון"
          />
        }
      />
      <p className="text-xs text-muted-foreground">{ABSENCE_RULE_TEXT}</p>
      {data.arboxFailed && (
        <p role="status" className="text-xs text-warning-emphasis">
          הכניסות מ-Arbox לא נטענו כרגע, לכן שחקנים שמחוברים ל-Arbox לא מופיעים ברשימה.
        </p>
      )}

      {rows.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">
          {filter === "waiting" ? "אין שחקנים שמחכים לשיחה" : "אין כרגע שחקנים שלא מגיעים"}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">שם</TableHead>
                <TableHead className="text-start">שיחה</TableHead>
                <TableHead className="text-start">אימון אחרון</TableHead>
                <TableHead className="text-start">מצב</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((player) => (
                <AbsentRow key={player.profileId} player={player} reportMonth={reportMonth} onSaved={() => router.refresh()} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function AbsentRow({
  player,
  reportMonth,
  onSaved,
}: {
  player: AbsentPlayer;
  reportMonth: string;
  onSaved: () => void;
}) {
  return (
    <TableRow>
      <TableCell className="font-medium">
        <Link href={`/admin/users/${player.profileId}`} className="hover:underline">
          {player.name}
        </Link>
      </TableCell>
      <TableCell>
        <RetentionCallCell reportMonth={reportMonth} phone={player.phone} traineeName={player.name} onSaved={onSaved} />
      </TableCell>
      <TableCell className="whitespace-nowrap">
        <div className="tabular-nums">{shortDate(player.lastTrainedOn)}</div>
        <div className="text-xs font-semibold text-destructive">לפני {player.daysAway} ימים</div>
      </TableCell>
      <TableCell>
        {player.calledOn === null ? (
          <Badge variant="outline" className="border-destructive/40 font-normal text-destructive">
            ממתין לשיחה
          </Badge>
        ) : (
          <Badge variant="outline" className="font-normal">
            שיחה תועדה ב-{shortDate(player.calledOn)}
          </Badge>
        )}
      </TableCell>
    </TableRow>
  );
}
