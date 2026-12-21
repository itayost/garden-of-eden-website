import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONTACT_KIND_LABELS } from "../lib/contacts";
import { AUTHOR_LABELS, messageText, messageTime } from "../lib/message-text";
import type { Thread } from "../lib/queries";
import { HandledButton } from "./HandledButton";
import { ReplyBox } from "./ReplyBox";
import { StateBadge } from "./StateBadge";

export function ThreadView({ thread, now, callbackReady }: { thread: Thread; now: Date; callbackReady: boolean }) {
  const kind = CONTACT_KIND_LABELS[thread.contact.kind];
  return (
    <section className="flex flex-col rounded-lg border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/admin/whatsapp" className="lg:hidden" aria-label="חזרה לרשימה">
            <ArrowRight className="h-5 w-5" />
          </Link>
          <div>
            <h2 className="font-semibold">{thread.contact.name}</h2>
            <p className="text-xs text-muted-foreground" dir="ltr">
              {thread.contact.localPhone}
              {kind && <span dir="rtl"> · {kind}</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StateBadge state={thread.state} />
          {(thread.state === "waiting" || thread.state === "staff") && (
            <HandledButton conversationId={thread.id} shownLastMessageId={thread.lastMessageId} />
          )}
        </div>
      </header>

      {thread.handoff && (
        <div className="border-b bg-amber-50 px-4 py-3 text-sm dark:bg-amber-950/30">
          <p className="font-medium">הועבר לצוות: {thread.handoff.reason}</p>
          {thread.handoff.summary && <p className="text-muted-foreground">{thread.handoff.summary}</p>}
        </div>
      )}

      {/* Newest first, laid out bottom up: the thread opens at the latest message. */}
      <ol className="flex max-h-[60vh] flex-col-reverse gap-2 overflow-y-auto px-4 py-4">
        {thread.messages.map((message) => {
          const ours = message.author !== "customer";
          const who = message.author === "staff" ? (message.staffName ?? AUTHOR_LABELS.staff) : AUTHOR_LABELS[message.author];
          return (
            <li
              key={message.id}
              className={cn(
                "max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm",
                ours ? "self-end bg-primary/10" : "self-start bg-muted",
              )}
            >
              {who && <p className="mb-1 text-xs font-medium text-muted-foreground">{who}</p>}
              <p>{messageText(message.kind, message.body)}</p>
              <p className="mt-1 text-end text-[11px] text-muted-foreground">{messageTime(message.sentAt, now)}</p>
            </li>
          );
        })}
      </ol>

      <div className="border-t px-4 py-3">
        <ReplyBox
          conversationId={thread.id}
          inWindow={thread.inWindow}
          callbackReady={callbackReady}
          callbackText={thread.callbackText}
        />
      </div>
    </section>
  );
}
