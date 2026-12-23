import { ReceiptText } from "lucide-react";
import { LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import { INCOME_METHOD_LABEL, safeReceiptUrl, timeOf } from "../lib/format";
import type { IncomePayment } from "../lib/income";
import { DiscountLine, SaleAmount } from "./SaleAmount";

function takenBy(p: IncomePayment): string {
  if (p.collector.kind === "online") return "אונליין";
  if (p.collector.kind === "link") return `קישור · ${p.collector.staff.name}`;
  return p.collector.staff.name;
}

const inInstallments = (p: IncomePayment) => p.incomeMethod === "card" && p.installments > 1;

/** Every payment of the range: a table on a computer, two-line rows on a phone. */
export function PaymentsTable({ payments, multiDay }: { payments: readonly IncomePayment[]; multiDay: boolean }) {
  if (payments.length === 0) return <p className={LIST_EMPTY_CLASS}>לא נרשם תשלום בטווח הזה</p>;
  return (
    <>
      <div className="hidden lg:block">
        <Table className={cn(LIST_TABLE_CLASS, "[&_td]:whitespace-normal [&_td]:py-2.5")}>
          <TableHeader>
            <TableRow>
              <TableHead>{multiDay ? "תאריך" : "שעה"}</TableHead>
              <TableHead>חניך / הורה</TableHead>
              <TableHead>מסלול</TableHead>
              <TableHead>אמצעי</TableHead>
              <TableHead>סכום</TableHead>
              <TableHead>התקבל ע״י</TableHead>
              <TableHead>קבלה</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((p) => (
              <PaymentRow key={p.id} payment={p} multiDay={multiDay} />
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="divide-y divide-forest/10 lg:hidden">
        {payments.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0 text-[13px] text-muted-foreground">
              <p className="text-[15px] font-bold text-foreground">{p.childName}</p>
              <p>
                {p.planName} · {p.branchName}
              </p>
              <p>
                {multiDay && `${shortDate(p.day)} `}
                {timeOf(p.paidAt)} · {INCOME_METHOD_LABEL[p.incomeMethod]}
                {inInstallments(p) && `, ${p.installments} תשלומים`} · {takenBy(p)}
              </p>
              <DiscountLine payment={p} />
            </div>
            <span className="shrink-0">
              <SaleAmount amount={p.amountIls} status={p.status} />
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function PaymentRow({ payment: p, multiDay }: { payment: IncomePayment; multiDay: boolean }) {
  const receiptUrl = safeReceiptUrl(p.receiptUrl);
  return (
    <TableRow>
      <TableCell className="tabular-nums text-muted-foreground">
        {multiDay && <span className="block">{shortDate(p.day)}</span>}
        {timeOf(p.paidAt)}
      </TableCell>
      <TableCell>
        <span className="block font-bold">{p.childName}</span>
        <Quiet>{p.parentName}</Quiet>
      </TableCell>
      <TableCell>
        {p.planName}
        <Quiet>{p.branchName}</Quiet>
      </TableCell>
      <TableCell>
        {INCOME_METHOD_LABEL[p.incomeMethod]}
        {p.reference && <Quiet>אסמכתא {p.reference}</Quiet>}
        {inInstallments(p) && <Quiet>{p.installments} תשלומים</Quiet>}
      </TableCell>
      <TableCell>
        <SaleAmount amount={p.amountIls} status={p.status} />
        <DiscountLine payment={p} />
      </TableCell>
      <TableCell className="xl:whitespace-nowrap!">{takenBy(p)}</TableCell>
      <TableCell>
        {receiptUrl ? (
          <a
            href={receiptUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`קבלה של ${p.childName}`}
            className="grid size-10 place-items-center rounded-xl bg-chip text-forest outline-none transition-colors hover:bg-forest/15 focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <ReceiptText className="size-4" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-[13px] text-muted-foreground">אין</span>
        )}
      </TableCell>
    </TableRow>
  );
}

const Quiet = ({ children }: { children: React.ReactNode }) => (
  <span className="block text-[13px] text-muted-foreground">{children}</span>
);
