import type { QueueFilter } from "../../lib/queue-view";

/** The statuses a week's report moves through, as the bar splits them. */
export type BarPart = "held" | "pending" | "approved" | "sent";

export const STATUS_COLOR: Record<BarPart, string> = {
  held: "bg-[#C98A0B]",
  pending: "bg-attention-border",
  approved: "bg-[#A9C08F]",
  sent: "bg-done-ink",
};

/** The colour a filter's chip shares with its part of the bar; none for what is not in the bar. */
export const FILTER_COLOR: Partial<Record<QueueFilter, string>> = {
  todo: STATUS_COLOR.pending,
  approved: STATUS_COLOR.approved,
  sent: STATUS_COLOR.sent,
};
