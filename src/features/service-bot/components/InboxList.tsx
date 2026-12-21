import Link from "next/link";
import { cn } from "@/lib/utils";
import { CONTACT_KIND_LABELS } from "../lib/contacts";
import { AUTHOR_LABELS, messageText, messageTime } from "../lib/message-text";
import type { InboxRow } from "../lib/queries";
import { StateBadge } from "./StateBadge";

const authorPrefix = (author: keyof typeof AUTHOR_LABELS) => (AUTHOR_LABELS[author] ? `${AUTHOR_LABELS[author]}: ` : "");

export function InboxList({ rows, activeId, now }: { rows: readonly InboxRow[]; activeId: string | null; now: Date }) {
  if (rows.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground">עוד אין שיחות</p>;
  }
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {rows.map((row) => {
        const kind = CONTACT_KIND_LABELS[row.contact.kind];
        return (
          <li key={row.id}>
            <Link
              href={`/admin/whatsapp?c=${row.id}`}
              className={cn("block space-y-1 px-4 py-3 hover:bg-accent", row.id === activeId && "bg-accent")}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">
                  {row.contact.name}
                  {kind && <span className="ms-2 text-xs font-normal text-muted-foreground">{kind}</span>}
                </span>
                {row.lastMessage && (
                  <span className="shrink-0 text-xs text-muted-foreground">{messageTime(row.lastMessage.sentAt, now)}</span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm text-muted-foreground">
                  {row.lastMessage
                    ? authorPrefix(row.lastMessage.author) + messageText(row.lastMessage.kind, row.lastMessage.body)
                    : ""}
                </span>
                <StateBadge state={row.state} />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
