"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Handshake, MessageCircle, Pencil } from "lucide-react";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { LeadTraineesCard } from "@/features/lead-trainees/components/LeadTraineesCard";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { formatRelativeTime } from "@/lib/utils/date";
import { shortDateIn } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { cn } from "@/lib/utils";
import { formatPhoneToLocal } from "@/lib/validations/common";
import type { LeadTab } from "@/types/lead-tabs";
import { LEAD_SOURCE_LABELS, type Lead } from "@/types/leads";
import { LeadCloseDealDialog } from "../LeadCloseDealDialog";
import { LeadContactLogForm } from "../LeadContactLogForm";
import { LeadContactTimeline } from "../LeadContactTimeline";
import { callbackOwnerName } from "./CallbackPicker";
import { LeadCallback } from "./LeadCallback";
import { LeadDelete } from "./LeadDelete";
import { LeadEditForm } from "./LeadEditForm";
import { LeadMessages } from "./LeadMessages";
import { LeadQuestionnaire } from "./LeadQuestionnaire";
import { LeadStatusPicker } from "./LeadStatusPicker";
import { LeadWhatsApp } from "./LeadWhatsApp";
import { useLeadDetail } from "./useLeadDetail";

interface LeadRecordProps {
  /** The lead as the list has it. Mount with a key per lead. */
  lead: Lead;
  trainers: TrainerOption[];
  tabs: LeadTab[];
  today: string;
  /** Something was saved: the lead should stay open even if the filters now leave it out. */
  onChanged: () => void;
  onDeleted: () => void;
}

/** One lead: who it is, how to reach them, where it stands, and everything said so far. */
export function LeadRecord({ lead: row, trainers, tabs, today, onChanged, onDeleted }: LeadRecordProps) {
  const router = useRouter();
  const { lead, detail, failed, reload } = useLeadDetail(row);
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [writing, setWriting] = useState(false);
  const [closing, setClosing] = useState(false);
  // A saved phone may change who the lead is linked to: the card loads again.
  const [savedCount, setSavedCount] = useState(0);

  const changed = async () => {
    onChanged();
    router.refresh();
    await reload();
  };
  const saved = async () => {
    await changed();
    setSavedCount((count) => count + 1);
    setMode("view");
  };

  const about = [
    formatPhoneToLocal(lead.phone) || "בלי טלפון",
    lead.birth_year && `שנתון ${lead.birth_year}`,
    lead.is_from_haifa && "מחיפה",
  ].filter(Boolean);

  if (mode === "edit") {
    return (
      <section aria-label={`עריכת הליד ${lead.name}`} className={cn(LIST_CARD_CLASS, "space-y-5 p-4 lg:p-5")}>
        <h2 className="text-xl font-extrabold">עריכת פרטים</h2>
        <LeadEditForm lead={lead} trainers={trainers} tabs={tabs} onSaved={saved} onCancel={() => setMode("view")} />
        <div className="border-t border-forest/10 pt-4">
          <LeadDelete lead={lead} onDeleted={onDeleted} />
        </div>
      </section>
    );
  }

  return (
    <section aria-label={`הליד ${lead.name}`} className={cn(LIST_CARD_CLASS, "p-4 lg:p-5")}>
      <div className="space-y-4">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-[22px] font-extrabold leading-snug">{lead.name}</h2>
            <p className="text-sm tabular-nums text-muted-foreground">{about.join(" · ")}</p>
          </div>
          <Button
            variant="outline"
            className="h-11 shrink-0 rounded-xl font-bold lg:h-10"
            // Until the lead's own details are here, saving could write back an older row.
            disabled={!detail}
            onClick={() => setMode("edit")}
          >
            <Pencil aria-hidden="true" />
            עריכת פרטים
          </Button>
        </header>

        <div className="flex gap-2">
          <CallLink
            variant="button"
            target={{ kind: "lead", leadId: lead.id }}
            phone={lead.phone}
            contactName={lead.name}
            className="flex-1"
          />
          <Button
            variant="outline"
            size="tap"
            className="flex-1 font-bold"
            aria-expanded={writing}
            onClick={() => setWriting((now) => !now)}
          >
            <MessageCircle aria-hidden="true" />
            הודעת וואטסאפ
          </Button>
        </div>
        {writing && <LeadWhatsApp lead={lead} onSent={reload} />}

        <LeadCallback lead={lead} trainers={trainers} today={today} onChanged={changed} />

        {(lead.note || lead.additional_info) && (
          <dl className="space-y-1.5 text-[15px]">
            <NoteLine label="הערות" text={lead.note} />
            <NoteLine label="מידע נוסף" text={lead.additional_info} />
          </dl>
        )}

        <LeadStatusPicker lead={lead} onChanged={changed} />
        <LeadQuestionnaire lead={lead} />
        <LeadTraineesCard key={savedCount} leadId={lead.id} />
      </div>

      <div className="mt-5 space-y-3 border-t border-forest/10 pt-5">
        <h3 className="text-[15px] font-bold">יומן יצירת קשר</h3>
        <LeadContactLogForm
          leadId={lead.id}
          ownerName={callbackOwnerName(lead.assigned_trainer_id, trainers)}
          onSuccess={changed}
        />
        {detail ? (
          <>
            <LeadContactTimeline entries={detail.contactLog} today={today} />
            <LeadMessages messages={detail.sentMessages} responses={detail.flowResponses} />
          </>
        ) : failed ? (
          <Button variant="outline" size="tap" onClick={() => void reload()}>
            טעינה מחדש של היומן
          </Button>
        ) : (
          <Skeleton className="h-16 w-full rounded-xl" />
        )}
      </div>

      <footer className="mt-5 flex items-center gap-3 border-t border-forest/10 pt-4">
        {lead.status !== "closed" && (
          <Button variant="secondary" size="tap" className="font-bold" onClick={() => setClosing(true)}>
            <Handshake aria-hidden="true" />
            סגירת עסקה
          </Button>
        )}
        <p className="min-w-0 text-[13px] text-muted-foreground">
          {[
            lead.assigned_trainer?.full_name ? `משוייך ל${lead.assigned_trainer.full_name}` : "ללא שיוך",
            LEAD_SOURCE_LABELS[lead.source],
            `נוצר ${shortDateIn(israelDateStr(lead.created_at), today)}`,
            `עודכן ${formatRelativeTime(lead.updated_at)}`,
          ].join(" · ")}
        </p>
      </footer>

      <LeadCloseDealDialog lead={lead} open={closing} onOpenChange={setClosing} onSuccess={changed} />
    </section>
  );
}

function NoteLine({ label, text }: { label: string; text: string | null }) {
  if (!text) return null;
  return (
    <div className="whitespace-pre-line break-words">
      <dt className="inline text-muted-foreground">{label}: </dt>
      <dd className="inline">{text}</dd>
    </div>
  );
}
