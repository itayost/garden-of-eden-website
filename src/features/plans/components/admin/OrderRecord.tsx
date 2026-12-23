"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { FileText, Loader2, RefreshCw, SearchCheck, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { shortDateYear } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { paidNothing } from "@/lib/plans/paid";
import { PAYMENT_METHOD_LABELS_HE, type MorningWebhookEvent } from "@/types/plans";
import type { AdminOrderRow } from "../../lib/actions/admin-orders";
import { canIssueInvoice, canLookUp, closedReason, eventProblem, orderProblems, type OrderProblem } from "../../lib/order-list";
import { CreditNoteField } from "./CreditNoteField";
import { DiscountNote } from "./DiscountNote";
import { Amount, OrderStateMarks } from "./OrdersList";
import { useOrderActions } from "./useOrderActions";

/** One order beside the list: what it waits for with the button that does it, then its details. */
export function OrderRecord({ order }: { order: AdminOrderRow }) {
  const { pending, retry, issueInvoice, reconcile } = useOrderActions(order.id);
  const problems = orderProblems(order);
  const invoiceAsked = problems.some(({ act }) => act === "invoice");
  const closed = closedReason(order);

  const action = (problem: OrderProblem): ReactNode => {
    switch (problem.act) {
      case "retry":
        return <ActButton brand icon={RefreshCw} label="ניסיון חוזר" onClick={retry} pending={pending} />;
      case "reconcile":
        return <ActButton icon={SearchCheck} label="בדיקה מול פלאקארד" onClick={reconcile} pending={pending} />;
      case "invoice":
        return <ActButton icon={FileText} label="הפקת חשבונית" onClick={issueInvoice} pending={pending} />;
      case "credit_note":
        return order.refundAwaitingCreditNote && <CreditNoteField refundId={order.refundAwaitingCreditNote} />;
      case null:
        return null;
    }
  };

  return (
    <Card className="gap-4 p-4 lg:p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold leading-snug">{order.child_name}</h2>
          <span className="text-xl">
            <Amount order={order} />
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-1.5 text-[13.5px] text-muted-foreground">
          {order.parent_name}
          <span aria-hidden="true">·</span>
          <CallLink
            target={null}
            phone={order.payer_phone}
            contactName={order.parent_name || order.child_name}
            className="font-normal text-muted-foreground underline decoration-forest/30 [&_svg]:hidden"
          />
        </div>
      </div>

      {problems.map((problem) => (
        <div key={problem.title} className="space-y-3">
          <ProblemBox problem={problem} />
          {action(problem)}
        </div>
      ))}

      <dl className="divide-y divide-forest/10 text-[14.5px]">
        <Fact label="מסלול">{order.productName}</Fact>
        {order.invoice_subject && <Fact label="נושא">{order.invoice_subject}</Fact>}
        {order.branchName && <Fact label="סניף">{order.branchName}</Fact>}
        <Fact label="סטטוס">
          <OrderStateMarks order={{ ...order, agreementId: null }} />
          {closed && <span className="block text-[13px] font-normal text-muted-foreground">{closed}</span>}
        </Fact>
        {order.payment_method && (
          <Fact label="אמצעי תשלום">
            {paidNothing(order) ? "ללא תשלום" : PAYMENT_METHOD_LABELS_HE[order.payment_method]}
            {order.reference && ` · ${order.reference}`}
          </Fact>
        )}
        {order.list_price_ils !== null && (
          <Fact label={paidNothing(order) ? "ניתן חינם" : "הנחה"}>
            <DiscountNote
              listPrice={order.list_price_ils}
              reason={order.discount_reason}
              by={order.discountedByName}
              free={paidNothing(order)}
            />
          </Fact>
        )}
        {order.receivedByName && <Fact label='נרשם ע"י'>{order.receivedByName}</Fact>}
        <Fact label="נוצרה">{dayAndTime(order.created_at)}</Fact>
        <Fact label="טלפון להתחברות">
          <CallLink target={null} phone={order.login_phone} contactName={order.child_name} className="[&_svg]:hidden" />
        </Fact>
        {order.agreementId && (
          <Fact label="הסכם">
            {order.agreementSigned ? "נחתם" : <span className="text-attention-ink">עוד לא נחתם</span>}
          </Fact>
        )}
        <Fact label="חשבונית">
          {order.morning_document_url ? (
            <a href={order.morning_document_url} target="_blank" rel="noreferrer" className={CARD_LINK_CLASS}>
              פתיחה ב-Morning
            </a>
          ) : (
            noInvoiceText(order)
          )}
        </Fact>
      </dl>

      {canIssueInvoice(order) && !invoiceAsked && (
        <ActButton icon={FileText} label="הפקת חשבונית" onClick={issueInvoice} pending={pending} />
      )}
      {canLookUp(order) && (
        <ActButton outline icon={SearchCheck} label="בדיקה מול פלאקארד" onClick={reconcile} pending={pending} />
      )}
      {order.profile_id && (
        <Link href={`/admin/users/${order.profile_id}?tab=plans`} className={cn(CARD_LINK_CLASS, "self-start")}>
          לדף המתאמן
        </Link>
      )}
    </Card>
  );
}

/** A Morning delivery no order took: nothing to press here, only what to look for in Morning. */
export function EventRecord({ event }: { event: MorningWebhookEvent }) {
  return (
    <Card className="gap-4 p-4 lg:p-5">
      <h2 className="text-xl font-bold leading-snug">התראה מ-Morning</h2>
      <ProblemBox problem={eventProblem(event)} />
      <dl className="text-[14.5px]">
        <Fact label="התקבלה">{dayAndTime(event.received_at)}</Fact>
      </dl>
    </Card>
  );
}

const dayAndTime = (at: string) => `${shortDateYear(israelDateStr(at))} ${israelClock(at)}`;

function noInvoiceText(order: AdminOrderRow): string {
  if (paidNothing(order)) return "אין, ללא תשלום";
  if (order.payment_method === "arbox") return "נמצאת ב-Arbox";
  if (order.status !== "paid") return "אין";
  return order.fulfilled_at ? "לא הופקה" : "אחרי שהמסלול ייפתח";
}

function ProblemBox({ problem }: { problem: OrderProblem }) {
  const danger = problem.tone === "danger";
  return (
    <div
      className={cn(
        "rounded-xl border px-3.5 py-3 text-[13.5px]",
        danger ? "border-destructive/30 bg-destructive/5" : "border-attention-border bg-attention",
      )}
    >
      <p className={cn("font-bold", danger ? "text-destructive" : "text-attention-ink")}>{problem.title}</p>
      <p className="mt-0.5">{problem.detail}</p>
      {problem.technical && (
        <p className="mt-1.5 break-words text-xs text-muted-foreground">
          <bdi>{problem.technical}</bdi>
        </p>
      )}
    </div>
  );
}

interface ActButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  pending: boolean;
  /** The screen's one lime action. */
  brand?: boolean;
  outline?: boolean;
}

function ActButton({ icon: Icon, label, onClick, pending, brand = false, outline = false }: ActButtonProps) {
  return (
    <Button
      variant={brand ? "brand" : outline ? "outline" : "default"}
      size="tap"
      className="w-full font-bold"
      onClick={onClick}
      disabled={pending}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Icon aria-hidden="true" />}
      {label}
    </Button>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 py-1.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end font-semibold">{children}</dd>
    </div>
  );
}
