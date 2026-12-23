"use client";

import { CircleAlert, FileText } from "lucide-react";
import { LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { paidNothing } from "@/lib/plans/paid";
import { cn } from "@/lib/utils";
import { shortDateIn } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { PAYMENT_METHOD_LABELS_HE, type MorningWebhookEvent } from "@/types/plans";
import type { AdminOrderRow } from "../../lib/actions/admin-orders";
import { eventProblem, ORDER_STATE, orderProblems, type OrderFilter, type OrderProblem } from "../../lib/order-list";
import { shekels } from "../../lib/sale-summary";

export const orderRowId = (id: string) => `order-${id}`;

interface OrdersListProps {
  orders: readonly AdminOrderRow[];
  /** Morning deliveries no order took, last in "לטיפול". */
  events: readonly MorningWebhookEvent[];
  filter: OrderFilter;
  shownId: string | null;
  today: string;
  onOpen: (id: string) => void;
}

/** The orders: a table on a wide screen, rows below it. The last columns answer what the filter asks. */
export function OrdersList(props: OrdersListProps) {
  const { orders, events, filter } = props;
  if (orders.length + events.length === 0) {
    return <p className={LIST_EMPTY_CLASS}>{filter === "todo" ? "אין הזמנות שמחכות לטיפול" : "אין הזמנות להצגה"}</p>;
  }
  return (
    <>
      <OrdersTable {...props} />
      <ul className="divide-y divide-forest/10 xl:hidden">
        {orders.map((order) => (
          <PhoneRow key={order.id} order={order} filter={filter} today={props.today} shown={order.id === props.shownId} onOpen={() => props.onOpen(order.id)} />
        ))}
        {events.map((event) => (
          <li
            key={event.delivery_id}
            id={orderRowId(event.delivery_id)}
            className={cn(event.delivery_id === props.shownId && "lg:bg-chip")}
          >
            <button type="button" onClick={() => props.onOpen(event.delivery_id)} className={PHONE_ROW_CLASS}>
              <span className="block text-[15px] font-bold">התראה מ-Morning</span>
              <span className="block text-[13px] text-muted-foreground">{when(event.received_at, props.today)}</span>
              <ProblemText problem={eventProblem(event)} />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

const PHONE_ROW_CLASS =
  "block w-full px-3.5 py-3 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
const ROW_CLASS = "cursor-pointer data-[state=selected]:bg-chip";
const NAME_BUTTON_CLASS =
  "rounded text-start font-bold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

function OrdersTable({ orders, events, filter, shownId, today, onOpen }: OrdersListProps) {
  const state = (id: string) => (id === shownId ? "selected" : undefined);
  return (
    <Table className={cn("hidden xl:table", LIST_TABLE_CLASS)}>
      <TableHeader>
        <TableRow>
          <TableHead>תאריך</TableHead>
          <TableHead>חניך / הורה</TableHead>
          <TableHead>מסלול</TableHead>
          <TableHead>סכום</TableHead>
          {filter === "todo" && <TableHead>מה צריך לעשות</TableHead>}
          {filter === "discounts" && <TableHead>סיבת ההנחה</TableHead>}
          {filter !== "todo" && filter !== "discounts" && (
            <>
              <TableHead>סטטוס</TableHead>
              <TableHead className="w-20">חשבונית</TableHead>
            </>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id} data-state={state(order.id)} className={ROW_CLASS} onClick={() => onOpen(order.id)}>
            <When at={order.created_at} today={today} />
            <TableCell className="whitespace-normal py-2">
              <button
                type="button"
                className={NAME_BUTTON_CLASS}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(order.id);
                }}
              >
                {order.child_name}
              </button>
              <Small>{order.parent_name}</Small>
            </TableCell>
            <TableCell className="whitespace-normal py-2">
              {order.productName}
              <Small>{[order.invoice_subject && `נושא: ${order.invoice_subject}`, order.branchName].filter(Boolean).join(" · ")}</Small>
            </TableCell>
            <TableCell className="whitespace-normal py-2">
              <Amount order={order} />
              <Small>{paidHow(order)}</Small>
            </TableCell>
            <LastCells order={order} filter={filter} />
          </TableRow>
        ))}
        {events.map((event) => (
          <TableRow
            key={event.delivery_id}
            data-state={state(event.delivery_id)}
            className={ROW_CLASS}
            onClick={() => onOpen(event.delivery_id)}
          >
            <When at={event.received_at} today={today} />
            <TableCell colSpan={3}>
              <button type="button" className={NAME_BUTTON_CLASS}>
                התראה מ-Morning
              </button>
              <Small>לא שויכה להזמנה</Small>
            </TableCell>
            <TableCell className="whitespace-normal py-2">
              <ProblemText problem={eventProblem(event)} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function LastCells({ order, filter }: { order: AdminOrderRow; filter: OrderFilter }) {
  if (filter === "todo") {
    return (
      <TableCell className="whitespace-normal py-2">
        <ProblemText problem={orderProblems(order)[0]} />
      </TableCell>
    );
  }
  if (filter === "discounts") {
    return (
      <TableCell className="whitespace-normal py-2">
        {order.discount_reason}
        {order.discountedByName && <Small>ע&quot;י {order.discountedByName}</Small>}
      </TableCell>
    );
  }
  return (
    <>
      <TableCell className="whitespace-normal py-2">
        <OrderStateMarks order={order} />
        <ProblemText problem={orderProblems(order)[0]} />
      </TableCell>
      <TableCell onClick={(e) => e.stopPropagation()}>
        {order.morning_document_url ? (
          <a
            href={order.morning_document_url}
            target="_blank"
            rel="noreferrer"
            aria-label={`חשבונית של ${order.child_name}`}
            title="חשבונית"
            className="inline-flex size-10 items-center justify-center rounded-xl border border-forest/15 bg-card outline-none hover:bg-chip focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileText className="size-4" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-muted-foreground">אין</span>
        )}
      </TableCell>
    </>
  );
}

/** Whether it was paid, with an exception for an agreement the parent has yet to sign. */
export function OrderStateMarks({ order }: { order: AdminOrderRow }) {
  const { label, tone } = ORDER_STATE[order.status];
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {tone === "plain" ? <span className="text-muted-foreground">{label}</span> : <StateChip tone={tone}>{label}</StateChip>}
      {order.status === "paid" && order.agreementId && !order.agreementSigned && (
        <StateChip tone="attention">הסכם לא נחתם</StateChip>
      )}
    </span>
  );
}

function ProblemText({ problem }: { problem: OrderProblem | undefined }) {
  if (!problem) return null;
  return (
    <span
      className={cn(
        "flex items-start gap-1 text-[13px] font-semibold",
        problem.tone === "danger" ? "text-destructive" : "text-attention-ink",
      )}
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {problem.title}
    </span>
  );
}

interface PhoneRowProps {
  order: AdminOrderRow;
  filter: OrderFilter;
  today: string;
  /** Open beside the list, on a computer too narrow for the table. */
  shown: boolean;
  onOpen: () => void;
}

function PhoneRow({ order, filter, today, shown, onOpen }: PhoneRowProps) {
  return (
    <li id={orderRowId(order.id)} className={cn(shown && "lg:bg-chip")}>
      <button type="button" onClick={onOpen} className={PHONE_ROW_CLASS}>
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-bold">{order.child_name}</span>
          <Amount order={order} />
        </span>
        <span className="mt-0.5 block text-[13px] text-muted-foreground">
          {[order.productName, order.branchName, when(order.created_at, today)].filter(Boolean).join(" · ")}
        </span>
        {filter === "todo" && <ProblemText problem={orderProblems(order)[0]} />}
        {filter === "discounts" && (
          <span className="block text-[13px]">
            {[order.discount_reason, order.discountedByName && `ע"י ${order.discountedByName}`].filter(Boolean).join(" · ")}
          </span>
        )}
        {filter !== "todo" && filter !== "discounts" && (
          <span className="mt-1 block text-[13px]">
            <OrderStateMarks order={order} />
            <ProblemText problem={orderProblems(order)[0]} />
          </span>
        )}
      </button>
    </li>
  );
}

/** What was paid, the list price struck beside it; struck itself when the sale was undone as a mistake. */
export function Amount({ order }: { order: Pick<AdminOrderRow, "amount_ils" | "list_price_ils" | "status"> }) {
  return (
    <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap font-bold tabular-nums">
      {order.status === "voided" ? <s>{shekels(order.amount_ils)}</s> : shekels(order.amount_ils)}
      {order.list_price_ils !== null && (
        <s className="text-[13px] font-normal text-muted-foreground">{shekels(order.list_price_ils)}</s>
      )}
    </span>
  );
}

export function paidHow(order: Pick<AdminOrderRow, "payment_method" | "reference" | "receivedByName" | "amount_ils">): string {
  const method = paidNothing(order) ? "ללא תשלום" : order.payment_method && PAYMENT_METHOD_LABELS_HE[order.payment_method];
  return [method, order.reference, order.receivedByName].filter(Boolean).join(" · ");
}

const when = (at: string, today: string) => `${shortDateIn(israelDateStr(at), today)} ${israelClock(at)}`;

function When({ at, today }: { at: string; today: string }) {
  return (
    <TableCell className="tabular-nums">
      {shortDateIn(israelDateStr(at), today)}
      <Small>{israelClock(at)}</Small>
    </TableCell>
  );
}

function Small({ children }: { children: React.ReactNode }) {
  return children ? <div className="text-[13px] font-normal text-muted-foreground">{children}</div> : null;
}
