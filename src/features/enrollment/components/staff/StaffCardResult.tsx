import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, TriangleAlert, type LucideIcon } from "lucide-react";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { isRefundFlag } from "@/lib/payments/page-settlement";
import { formatIls } from "@/lib/utils/money";
import type { Order } from "@/types/plans";
import { JoinCard } from "../ui/JoinCard";
import { CopyLinkButton } from "./CopyLinkButton";

type ResultOrder = Pick<
  Order,
  | "status"
  | "amount_ils"
  | "approval_number"
  | "card_last4"
  | "installments"
  | "payer_phone"
  | "morning_document_url"
  | "fulfillment_error"
>;

interface StaffCardResultProps {
  order: ResultOrder;
  planName: string;
  typedBy: string | null;
  /** The parent's agreement: its link while unsigned, or null once signed or missing. */
  agreement: { signed: boolean; url: string } | null;
}

/** done: happened. wait: still to come. wrong: someone has to act on money or a Plan. */
type LineState = "done" | "wait" | "wrong";

const LINE_ICONS: Record<LineState, { icon: LucideIcon; tone: string }> = {
  done: { icon: CircleCheck, tone: "text-done-ink" },
  wait: { icon: CircleAlert, tone: "text-attention-ink" },
  wrong: { icon: TriangleAlert, tone: "text-destructive" },
};

function Line({ state, title, children }: { state: LineState; title: ReactNode; children?: ReactNode }) {
  const { icon: Icon, tone } = LINE_ICONS[state];
  return (
    <li className="flex items-start gap-3 py-3.5">
      <Icon className={`mt-0.5 size-[21px] shrink-0 ${tone}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{title}</p>
        {children && <div className="break-words text-sm text-muted-foreground">{children}</div>}
      </div>
    </li>
  );
}

/**
 * What a card typed by an Admin led to, read from the order: the charge,
 * the Plan, the receipt and the agreement the parent still signs. The
 * WhatsApp confirmation went out with the Plan (notifyOrderFulfilled).
 */
export function StaffCardResult({ order, planName, typedBy, agreement }: StaffCardResultProps) {
  const details = [
    formatIls(Number(order.amount_ils)),
    order.approval_number && `אישור ${order.approval_number}`,
    order.card_last4 && `כרטיס ${order.card_last4}`,
    order.installments > 1 && `${order.installments} תשלומים`,
    typedBy && `הוקלד על ידי ${typedBy}`,
  ].filter(Boolean);
  const note = order.fulfillment_error;

  return (
    <JoinCard className="gap-2.5 p-5">
      <div className="space-y-1">
        <h2 className="text-xl font-bold">
          {order.status === "paid" ? "החיוב עבר" : order.status === "refunded" ? "החיוב הוחזר" : "הרישום בוטל"}
        </h2>
        <p className="text-sm text-muted-foreground">{details.join(" · ")}</p>
      </div>
      <ul className="divide-y divide-forest/12">
        {note && isRefundFlag(note) ? (
          <Line state="wrong" title="חיוב כפול: יש להחזיר אותו בפלאקארד">
            {note}
          </Line>
        ) : note ? (
          <Line state="wrong" title="החיוב עבר, אבל המסלול לא נוצר">
            אפשר לנסות שוב מ
            <a href="/admin/orders" className="font-semibold text-forest underline underline-offset-[3px]">
              עמוד ההזמנות
            </a>
            . {note}
          </Line>
        ) : (
          <Line state="done" title="המסלול נרשם">
            {planName}
          </Line>
        )}
        {order.morning_document_url ? (
          <Line
            state="done"
            title={
              <a
                href={order.morning_document_url}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-[3px]"
              >
                חשבונית מס קבלה
              </a>
            }
          />
        ) : (
          <Line state="wait" title="החשבונית עוד לא הופקה">
            אפשר לבדוק אותה בעמוד ההזמנות.
          </Line>
        )}
        <Line state="done" title="האישור להורה יוצא בוואטסאפ, עם הקישור לחתימה">
          <bdi dir="ltr">{formatPhoneToLocal(order.payer_phone)}</bdi>
        </Line>
        {agreement && (
          <Line
            state={agreement.signed ? "done" : "wait"}
            title={agreement.signed ? "ההסכם נחתם" : "ההסכם ממתין לחתימת ההורה"}
          >
            {!agreement.signed && <CopyLinkButton url={agreement.url} label="העתק קישור לחתימה" />}
          </Line>
        )}
      </ul>
    </JoinCard>
  );
}
