"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2 } from "lucide-react";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { Button } from "@/components/ui/button";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { approveRefusal } from "../../lib/approval";
import { PARENT_TARGET_WORDS, PLAYER_TARGET_WORDS } from "../../lib/guardrails";
import type { ReportDetail } from "../../lib/queries/queue";
import { queueHref, storyHref, type QueueLocation } from "../../lib/queue-view";
import type { ReportAudience } from "../../lib/report-token";
import { reportWeekLabel } from "../../lib/report-week";
import { sentenceFacts } from "../../lib/sentence-facts";
import { DeliveryPanel, ReportChip } from "./Delivery";
import { FactSheetView } from "./FactSheetView";
import { ReaderActions } from "./ReaderActions";
import { AudienceTabs, GenderPicker, HoldReasons, MissedYouPreview, TextField } from "./ReaderParts";
import { SentenceText } from "./SentenceText";
import { useReportActions } from "./useReportActions";

interface ReportReaderProps {
  report: ReportDetail;
  /** The queue's place without ?report=; "אישור והבא" opens the next row in it. */
  location: QueueLocation;
  /** The row after this one in the list in view, or null after the last. */
  nextId: string | null;
  /** This report's place in the list in view, or null when it is not in it. */
  position: { index: number; total: number } | null;
}

/** True when a key press belongs to a field, a dialog's button or a shortcut of the browser. */
function isTyping(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  const field = target?.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], [role='alertdialog'], [role='menu']");
  return field !== null || event.metaKey || event.ctrlKey || event.altKey;
}

/**
 * One report, read sentence by sentence with its facts beside it. Read is the
 * default; עריכה opens both texts. "אישור והבא" approves and opens the next
 * report of the list, so a morning's work never goes back to the list. The
 * actions stay in view: at the card's foot on a computer, where A approves
 * and E edits, and at the bottom of the screen on a phone.
 */
export function ReportReader({ report, location, nextId, position }: ReportReaderProps) {
  const router = useRouter();
  const closeHref = queueHref({ ...location, report: undefined });
  const next = () => router.replace(nextId ? queueHref({ ...location, report: nextId }) : closeHref, { scroll: false });
  const actions = useReportActions(report, next);
  const { busy, locked } = actions;

  const [editing, setEditing] = useState(false);
  const [audience, setAudience] = useState<ReportAudience>("player");
  const [playerText, setPlayerText] = useState(report.playerText ?? "");
  const [parentText, setParentText] = useState(report.parentText ?? "");

  const isReport = report.kind === "report";
  const isOpen = report.status === "pending" || report.status === "held";
  const written = isReport && report.writtenAt !== null;
  const editable = written && isOpen;
  const dirty = playerText !== (report.playerText ?? "") || parentText !== (report.parentText ?? "");
  const hasTexts = playerText.trim() !== "" && parentText.trim() !== "";
  const missingGender = report.holdReasons.some((reason) => reason.code === "missing_gender");
  const asksGender = missingGender && isOpen;
  // The server checks again; this only keeps A and the button from asking for a refusal.
  const refusal = approveRefusal(report);
  const canApprove = !locked && isOpen && !dirty && hasTexts && isReport && refusal === null;
  // What a report still in the queue offers; "התגעגענו" can only be held, once.
  const hasActions = isReport ? isOpen || report.status === "approved" : report.status === "pending" || report.status === "approved";

  const views = useMemo(() => {
    const sheet = report.stored?.sheet;
    if (!sheet) return null;
    return {
      player: sentenceFacts(report.playerText ?? "", sheet, report.firstName),
      parent: sentenceFacts(report.parentText ?? "", sheet, report.firstName),
    };
  }, [report.stored, report.playerText, report.parentText, report.firstName]);

  async function save() {
    if (await actions.save(playerText, parentText)) setEditing(false);
  }

  function cancelEdit() {
    setPlayerText(report.playerText ?? "");
    setParentText(report.parentText ?? "");
    setEditing(false);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (isTyping(event)) return;
      if (event.code === "KeyA" && canApprove && !editing) {
        event.preventDefault();
        actions.approve();
      } else if (event.code === "KeyE" && editable && !editing) {
        event.preventDefault();
        setEditing(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions, canApprove, editable, editing]);

  const about = [
    report.branchNames.join(", "),
    // Opened from a link, the report may be of another week than the list's.
    report.weekStart === location.week ? "" : `שבוע ${reportWeekLabel(report.weekStart)}`,
    position ? `${position.index + 1} מתוך ${position.total}` : "",
  ].filter((part) => part !== "");
  const shownText = (audience === "player" ? report.playerText : report.parentText) ?? "";

  return (
    <article
      className={cn(
        LIST_CARD_CLASS,
        "lg:max-h-[calc(100dvh-5.75rem)] lg:overflow-y-auto",
        hasActions && "max-lg:mb-20",
      )}
      aria-label={`הדוח של ${report.fullName}`}
    >
      <div className="space-y-4 p-4 lg:p-6">
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-2.5 text-xl font-bold">
              <Link
                href={`/admin/users/${report.traineeId}`}
                className="underline decoration-forest/25 underline-offset-[6px] hover:decoration-forest"
              >
                {report.fullName}
              </Link>
              <ReportChip status={report.status} delivery={report.delivery} />
            </h2>
            <p className="mt-1 text-[13.5px] text-muted-foreground">{about.join(" · ")}</p>
          </div>
          {written && !editing && (
            <Link
              href={storyHref(report.id, audience, { branch: location.branch, tab: location.tab })}
              className={CARD_LINK_CLASS}
            >
              {report.status === "sent" ? "איך הסטורי נראה" : "איך הסטורי ייראה"}
            </Link>
          )}
        </header>

        {report.delivery && !isOpen && <DeliveryPanel delivery={report.delivery} sentAt={report.sentAt} />}
        {asksGender && <GenderPicker busy={busy} locked={locked} onPick={actions.setGender} />}
        <HoldReasons reasons={asksGender ? report.holdReasons.filter(({ code }) => code !== "missing_gender") : report.holdReasons} />

        {!isReport ? (
          <MissedYouPreview firstName={report.firstName} />
        ) : editing ? (
          <div className="grid gap-4 xl:grid-cols-2">
            <TextField id="player-text" label="לשחקן" value={playerText} target={PLAYER_TARGET_WORDS} onChange={setPlayerText} />
            <TextField id="parent-text" label="להורה" value={parentText} target={PARENT_TARGET_WORDS} onChange={setParentText} />
            <p className="text-[13px] text-muted-foreground xl:col-span-2">
              {"{שם}"} יוחלף בשם הפרטי. כל מספר נבדק שוב מול הנתונים בשמירה.
            </p>
          </div>
        ) : !written ? (
          asksGender ? null : <p className="text-[15px] text-muted-foreground">הטקסט עוד לא נכתב</p>
        ) : (
          <>
            <AudienceTabs audience={audience} onPick={setAudience} report={report} />
            {views ? (
              <SentenceText paragraphs={views[audience]} />
            ) : (
              <p className="whitespace-pre-line leading-relaxed">{shownText}</p>
            )}
            {(report.editedByName || report.editRatio !== null) && (
              <p className="text-[13px] text-muted-foreground">
                {report.editedByName ? `נערך על ידי ${report.editedByName}` : "נערך"}
                {report.editRatio !== null ? ` (${Math.round(report.editRatio * 100)}% שינוי)` : ""}
              </p>
            )}
          </>
        )}

        {report.stored && (
          <details className="group border-t border-forest/10">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-[15px] font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              דף העובדות המלא
              <ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <div className="pb-2 pt-1">
              <FactSheetView sheet={report.stored.sheet} body={report.stored.body} firstName={report.firstName} />
            </div>
          </details>
        )}
      </div>

      {hasActions && (
        <footer className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-forest/10 bg-card p-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] lg:sticky lg:inset-x-auto lg:px-6 lg:py-3.5">
          {editing ? (
            <>
              <Button
                type="button"
                size="tap"
                onClick={save}
                disabled={locked || !dirty || !hasTexts}
                className="font-bold max-lg:flex-1"
              >
                {busy === "save" && <Loader2 className="animate-spin" aria-hidden="true" />}
                שמירת השינויים
              </Button>
              <Button type="button" variant="ghost" size="tap" onClick={cancelEdit} disabled={locked}>
                ביטול
              </Button>
            </>
          ) : (
            <ReaderActions
              actions={actions}
              open={isReport && isOpen && !missingGender}
              canApprove={canApprove}
              refusal={refusal}
              hasNext={nextId !== null}
              canEdit={editable}
              onEdit={() => setEditing(true)}
              canRewrite={report.stored !== null}
            />
          )}
        </footer>
      )}
    </article>
  );
}
