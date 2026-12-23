import { shortDateYear } from "@/lib/utils/iso-date";

/** What a payment sheet's bottom bar says: how much, against which list price, and when the plan starts. Pure. */
export interface SaleAmounts {
  /** What will be paid now; null while nothing is picked or typed. */
  amount: number | null;
  /** The list price, shown struck beside it, when less is paid. */
  list: number | null;
}

export function saleAmounts({
  price,
  discounted = null,
  free = false,
}: {
  /** The product's list price, a manual card's typed price, or what Arbox took. */
  price: number | null;
  discounted?: number | null;
  free?: boolean;
}): SaleAmounts {
  if (price === null) return { amount: null, list: null };
  const amount = free ? 0 : (discounted ?? price);
  return { amount, list: amount < price ? price : null };
}

export const shekels = (amount: number) => `₪${amount.toLocaleString("he-IL")}`;

/** Where a sale made now lands behind the trainee's running plans. */
export interface QueueStart {
  startsOn: string;
  startsAfterCurrent: boolean;
  startsWhenCardRunsOut: boolean;
}

export function saleStart({
  chosen,
  queue = null,
  today,
}: {
  /** The day staff chose; null where the queue decides. */
  chosen: string | null;
  queue?: QueueStart | null;
  today: string;
}): string {
  if (chosen === null && queue?.startsWhenCardRunsOut) {
    return `מתחיל כשהכרטיסייה תיגמר, לכל המאוחר ב-${shortDateYear(queue.startsOn)}`;
  }
  if (chosen === null && queue?.startsAfterCurrent) {
    return `מתחיל ב-${shortDateYear(queue.startsOn)}, אחרי סיום המסלול הנוכחי`;
  }
  const day = chosen || today;
  return day === today ? `מתחיל היום, ${shortDateYear(day)}` : `מתחיל ב-${shortDateYear(day)}`;
}
