import { AlertTriangle, CheckCircle2, CircleAlert } from "lucide-react";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { isRefundFlag } from "@/lib/payments/page-settlement";
import type { Order } from "@/types/plans";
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

function Line({ ok, children }: { ok: boolean | null; children: React.ReactNode }) {
  const Icon = ok === true ? CheckCircle2 : ok === false ? AlertTriangle : CircleAlert;
  const tone = ok === true ? "text-success" : ok === false ? "text-destructive" : "text-amber-600";
  return (
    <li className="flex gap-3 border-b border-black/10 py-3 last:border-b-0">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone}`} />
      <div className="text-sm">{children}</div>
    </li>
  );
}

/**
 * What a card typed by an Admin led to, read from the order: the charge,
 * the Plan, the receipt and the agreement the parent still signs. The
 * WhatsApp confirmation went out with the Plan (notifyOrderFulfilled).
 */
export function StaffCardResult({ order, planName, typedBy, agreement }: StaffCardResultProps) {
  const amount = `₪${Number(order.amount_ils).toLocaleString("he-IL")}`;
  const details = [
    amount,
    order.approval_number && `אישור ${order.approval_number}`,
    order.card_last4 && `כרטיס ${order.card_last4}`,
    order.installments > 1 && `${order.installments} תשלומים`,
    typedBy && `הוקלד על ידי ${typedBy}`,
  ].filter(Boolean);
  const note = order.fulfillment_error;

  return (
    <section className="space-y-2 rounded-2xl border bg-white p-4 sm:p-6">
      <h2 className="text-xl font-bold">
        {order.status === "paid" ? "החיוב עבר" : order.status === "refunded" ? "החיוב הוחזר" : "הרישום בוטל"}
      </h2>
      <p className="text-sm text-black/60">{details.join(" · ")}</p>
      <ul>
        {note && isRefundFlag(note) ? (
          <Line ok={false}>
            <div className="font-medium">חיוב כפול: יש להחזיר אותו בפלאקארד</div>
            <div className="text-black/60">{note}</div>
          </Line>
        ) : note ? (
          <Line ok={false}>
            <div className="font-medium">החיוב עבר, אבל המסלול לא נוצר</div>
            <div className="text-black/60">
              אפשר לנסות שוב מ<a href="/admin/orders" className="underline">עמוד ההזמנות</a>. {note}
            </div>
          </Line>
        ) : (
          <Line ok={true}>
            <div className="font-medium">המסלול נרשם</div>
            <div className="text-black/60">{planName}</div>
          </Line>
        )}
        {order.morning_document_url ? (
          <Line ok={true}>
            <a href={order.morning_document_url} target="_blank" rel="noreferrer" className="font-medium underline">
              חשבונית מס קבלה
            </a>
          </Line>
        ) : (
          <Line ok={null}>
            <div className="font-medium">החשבונית עוד לא הופקה</div>
            <div className="text-black/60">אפשר לבדוק אותה בעמוד ההזמנות.</div>
          </Line>
        )}
        <Line ok={true}>
          <div className="font-medium">האישור להורה יוצא בוואטסאפ, עם הקישור לחתימה</div>
          <div className="text-black/60" dir="ltr">
            {formatPhoneToLocal(order.payer_phone)}
          </div>
        </Line>
        {agreement && (
          <Line ok={agreement.signed ? true : null}>
            <div className="font-medium">{agreement.signed ? "ההסכם נחתם" : "ההסכם ממתין לחתימת ההורה"}</div>
            {!agreement.signed && <CopyLinkButton url={agreement.url} label="העתק קישור לחתימה" />}
          </Line>
        )}
      </ul>
    </section>
  );
}
