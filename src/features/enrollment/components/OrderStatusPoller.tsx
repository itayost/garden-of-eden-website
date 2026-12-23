"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Check, Clock, LoaderCircle, Mail, MessageCircle, type LucideIcon } from "lucide-react";
import { startSentence } from "@/lib/plans/confirmation-copy";
import type { PlanStart } from "@/lib/plans/plan-queue";
import { getOrderStatusAction } from "../lib/actions/order-status";
import { JoinCard } from "./ui/JoinCard";
import { JoinSteps } from "./ui/JoinSteps";
import { NoticeCard } from "./ui/NoticeCard";
import { WhatsAppButton } from "./ui/WhatsAppButton";

const POLL_MS = 3_000;
const MAX_POLLS = 20;

type View = "waiting" | "confirmed" | "timeout";

function NextLine({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <li className="flex items-center gap-3 py-3 text-[15.5px]">
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-chip">
        <Icon className="size-5" />
      </span>
      {children}
    </li>
  );
}

/** What happened to the payment, asked every few seconds until it is settled. */
export function OrderStatusPoller({ orderId, steps }: { orderId: string; steps: readonly string[] }) {
  const [view, setView] = useState<View>("waiting");
  const [start, setStart] = useState<PlanStart | null>(null);

  useEffect(() => {
    let polls = 0;
    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      polls += 1;
      const result = await getOrderStatusAction(orderId);
      if (cancelled) return;
      // Paid comes a moment before the Plan exists: keep polling for its
      // start, and confirm without it once fulfillment failed or is slow.
      if ("status" in result && result.status === "paid" && (result.settled || polls >= MAX_POLLS)) {
        setStart(result.start);
        setView("confirmed");
        return;
      }
      // Failed or expired will not turn into paid by waiting.
      if ("status" in result && (result.status === "failed" || result.status === "expired")) {
        setView("timeout");
        return;
      }
      if (polls >= MAX_POLLS) {
        setView("timeout");
        return;
      }
      setTimeout(tick, POLL_MS);
    };
    tick();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const last = steps.length - 1;
  if (view === "confirmed") {
    return (
      <div className="space-y-[18px]">
        <JoinSteps steps={steps} current={last} done />
        <div className="space-y-3.5 pt-2">
          <span aria-hidden className="flex size-14 items-center justify-center rounded-2xl bg-done text-done-ink">
            <Check className="size-[30px]" strokeWidth={2.6} />
          </span>
          <h1 className="text-[28px] font-extrabold leading-tight">התשלום התקבל</h1>
        </div>
        <JoinCard className="py-1">
          <ul className="divide-y divide-forest/12">
            {start && <NextLine icon={CalendarDays}>{startSentence(start)}</NextLine>}
            <NextLine icon={MessageCircle}>קוד ההתחברות לאפליקציה יגיע בוואטסאפ למספר של החניך.</NextLine>
            <NextLine icon={Mail}>החשבונית תגיע למייל.</NextLine>
          </ul>
        </JoinCard>
      </div>
    );
  }

  return (
    <div className="space-y-[18px]">
      <JoinSteps steps={steps} current={last} />
      {view === "timeout" ? (
        <NoticeCard icon={Clock} tone="attention" as="h1" title="התשלום בטיפול" action={<WhatsAppButton />}>
          אישור התשלום יגיע בוואטסאפ בדקות הקרובות.
        </NoticeCard>
      ) : (
        <NoticeCard icon={LoaderCircle} spin as="h1" title="ממתינים לאישור התשלום">
          <p role="status">זה לוקח כמה שניות.</p>
        </NoticeCard>
      )}
    </div>
  );
}
