"use client";

import Link from "next/link";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { cn } from "@/lib/utils";
import { CONTACT_KIND_LABELS } from "../lib/contacts";
import { filterInbox, INBOX_FILTER_LABELS, INBOX_FILTERS, type InboxFilter } from "../lib/inbox-filter";
import { AUTHOR_LABELS, messageText, messageTime } from "../lib/message-text";
import type { InboxRow } from "../lib/queries";
import { ConversationStatus } from "./ConversationStatus";
import { useInboxFilter } from "./useInboxFilter";

/** The filters over the list, each with how many conversations it holds. */
export function InboxFilters({ rows }: { rows: readonly InboxRow[] }) {
  const [filter, setFilter] = useInboxFilter();
  return (
    <FilterChips
      label="אילו שיחות"
      chips={INBOX_FILTERS.map((key) => ({
        key,
        label: INBOX_FILTER_LABELS[key],
        count: filterInbox(rows, key).length,
      }))}
      picked={filter}
      onPick={(key) => void setFilter(key)}
    />
  );
}

/** The conversations, waiting first; on a computer the list scrolls inside its card. */
export function InboxList({ rows, activeId, now }: { rows: readonly InboxRow[]; activeId: string | null; now: Date }) {
  const [filter] = useInboxFilter();
  const shown = filterInbox(rows, filter);
  if (shown.length === 0) {
    return (
      <div className={LIST_CARD_CLASS}>
        <p className={LIST_EMPTY_CLASS}>{rows.length === 0 ? "עוד אין שיחות" : "אין שיחות במצב הזה"}</p>
      </div>
    );
  }
  return (
    <ul className={cn(LIST_CARD_CLASS, "divide-y divide-forest/10 lg:max-h-full lg:overflow-y-auto")}>
      {shown.map((row) => (
        <li key={row.id}>
          <ConversationLink row={row} filter={filter} active={row.id === activeId} now={now} />
        </li>
      ))}
    </ul>
  );
}

const authorPrefix = (author: keyof typeof AUTHOR_LABELS) => (AUTHOR_LABELS[author] ? `${AUTHOR_LABELS[author]}: ` : "");

function ConversationLink({ row, filter, active, now }: { row: InboxRow; filter: InboxFilter; active: boolean; now: Date }) {
  const kind = CONTACT_KIND_LABELS[row.contact.kind];
  const message = row.lastMessage;
  return (
    <Link
      href={`/admin/whatsapp?c=${row.id}${filter === "all" ? "" : `&show=${filter}`}`}
      aria-current={active ? "true" : undefined}
      className={cn(
        "block space-y-0.5 px-4 py-3 outline-none hover:bg-chip/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        active && "bg-chip hover:bg-chip",
      )}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[15px] font-bold">
          {row.contact.name}
          {kind && <span className="ms-1.5 text-[13px] font-normal text-muted-foreground">{kind}</span>}
        </span>
        {message && (
          <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{messageTime(message.sentAt, now)}</span>
        )}
      </span>
      <span className={cn("block truncate text-sm", row.state !== "waiting" && "text-muted-foreground")}>
        {message ? authorPrefix(message.author) + messageText(message.kind, message.body) : ""}
      </span>
      <ConversationStatus state={row.state} waitingSince={row.waitingSince} now={now} className="text-[13px]" />
    </Link>
  );
}
