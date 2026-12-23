import { BellRing, Link2, MessageCircle, Snowflake, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { DayNumber, StateChip } from "@/features/player-page/components/PlayerCard";
import {
  RECENTLY_EXPIRED_DAYS,
  STAFF_ENDING_DAYS,
  STAFF_ENDING_SESSIONS,
  type EndingEntry,
  type EndingFilter,
  type ExpiredEntry,
} from "@/features/finance/lib/ending-soon";
import { endingWhen } from "@/features/finance/lib/ending-when";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import { formatPhoneToLocal, normalizePhoneIL } from "@/lib/validations/common";
import { waShareUrl } from "@/lib/whatsapp/share";
import type { EndingRetentionRow } from "@/lib/retention/ending-soon-load";

export type EndingTabRow = EndingEntry<EndingRetentionRow> | ExpiredEntry<EndingRetentionRow>;

export const ENDING_FILTER_LABELS: Record<EndingFilter, string> = {
  all: "כל המסתיימים",
  link: "קישור ממתין",
  reminded: "קיבלו תזכורת",
  arbox: "שולם ב-Arbox",
  expired: "פגו לאחרונה",
};

/** Who counts as ending, above the list. */
export const ENDING_RULE_TEXT = `מסלול בקריית אתא שמסתיים בעוד ${STAFF_ENDING_DAYS} ימים או פחות, או כרטיסייה עם ${STAFF_ENDING_SESSIONS} אימונים או פחות. ההורה מקבל תזכורת לבד ב-3 ימים או אימון אחד.`;

/** Who counts as recently expired, beside that list's title. */
export const EXPIRED_RULE_TEXT = `${RECENTLY_EXPIRED_DAYS} הימים האחרונים, בלי מסלול חדש`;

/** The day it ends, or the sessions a card has left; red only for whoever to call today. */
export function EndsCell({ row, className }: { row: EndingTabRow; className?: string }) {
  const when = endingWhen(row);
  return (
    <div className={cn("whitespace-nowrap leading-snug", className)}>
      {when.day ? (
        <DayNumber className="text-[25px]">{when.day}</DayNumber>
      ) : (
        <span className={cn("text-base font-bold", when.urgent && "text-destructive")}>{when.main}</span>
      )}
      <span className={cn("block text-[13px]", when.urgent ? "font-bold text-destructive" : "text-muted-foreground")}>
        {when.note}
      </span>
    </div>
  );
}

const FLAG_ICON = "me-1 size-3.5 shrink-0";

/** What already happened with this renewal; amber only where no reminder will go out by itself. */
export function EndingFlags({ row }: { row: EndingTabRow }) {
  return (
    <>
      {row.linkWaiting && (
        <StateChip>
          <Link2 className={FLAG_ICON} aria-hidden="true" />
          קישור ממתין
        </StateChip>
      )}
      {row.reminded && (
        <StateChip>
          <BellRing className={FLAG_ICON} aria-hidden="true" />
          תזכורת נשלחה
        </StateChip>
      )}
      {row.frozen && (
        <StateChip>
          <Snowflake className={FLAG_ICON} aria-hidden="true" />
          {row.frozen.endsOn ? `מוקפא עד ${shortDate(row.frozen.endsOn)}` : "מוקפא"}
        </StateChip>
      )}
      {row.paidInArbox && (
        <StateChip tone="attention">
          <Store className={FLAG_ICON} aria-hidden="true" />
          שולם ב-Arbox · אין תזכורת
        </StateChip>
      )}
    </>
  );
}

export const hasFlags = (row: EndingTabRow) =>
  row.linkWaiting || row.reminded || row.frozen !== null || row.paidInArbox;

/** The parent (else the trainee) to reach. */
export function ContactCell({ row }: { row: EndingTabRow }) {
  return (
    <div className="whitespace-normal leading-snug">
      <span className="block">{row.contactIsTrainee ? "החניך" : (row.guardianName ?? "הורה לא רשום")}</span>
      <span className="text-[13px] tabular-nums text-muted-foreground">
        {row.contactPhone ? formatPhoneToLocal(row.contactPhone) : "אין טלפון"}
      </span>
    </div>
  );
}

/** Call and WhatsApp to the contact: icons in the table, named buttons on a card. */
export function ContactButtons({ row, named = false }: { row: EndingTabRow; named?: boolean }) {
  if (!row.contactPhone) return null;
  const who = row.contactIsTrainee ? "חניך" : "הורה";
  const name = row.contactIsTrainee ? row.traineeName : (row.guardianName ?? "הורה");
  const firstName = row.contactIsTrainee ? "חניך" : (row.guardianName?.trim().split(/\s+/)[0] ?? "הורה");
  // Calls are documented under the retention row's phone, whoever was called.
  const notePhone = normalizePhoneIL(row.noteKey.phone);
  const whatsapp = waShareUrl(row.contactPhone, "");

  return (
    <>
      <CallLink
        variant={named ? "button" : "icon"}
        target={notePhone ? { kind: "retention", reportMonth: row.noteKey.reportMonth, phone: notePhone } : null}
        phone={row.contactPhone}
        contactName={row.traineeName}
        label={`להתקשר ל${firstName}`}
        className={named ? "min-w-0 flex-1 basis-[42%] bg-chip text-forest hover:bg-forest/10" : "size-10"}
      />
      <Button
        asChild
        variant={named ? "outline" : "ghost"}
        className={named ? "h-11 min-w-0 flex-1 basis-[42%] rounded-xl font-bold" : "size-10 rounded-xl bg-chip p-0 hover:bg-forest/10"}
      >
        <a href={whatsapp} target="_blank" rel="noreferrer" aria-label={`וואטסאפ ל${who} ${name}`}>
          <MessageCircle aria-hidden="true" />
          {named && "וואטסאפ"}
        </a>
      </Button>
    </>
  );
}
