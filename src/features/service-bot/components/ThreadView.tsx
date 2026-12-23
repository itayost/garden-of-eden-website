import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { israelClock } from "@/lib/utils/israel-time";
import { CONTACT_KIND_LABELS } from "../lib/contacts";
import { AUTHOR_LABELS, dayLabel, messageText } from "../lib/message-text";
import type { Thread, ThreadMessage } from "../lib/queries";
import { BackToList } from "./BackToList";
import { ContactLinks } from "./ContactLinks";
import { ConversationStatus } from "./ConversationStatus";
import { HandledButton } from "./HandledButton";
import { ReplyBox } from "./ReplyBox";

/** One conversation, the height it is given: who writes on top, the messages, and the reply always at the bottom. */
export function ThreadView({ thread, now, callbackReady }: { thread: Thread; now: Date; callbackReady: boolean }) {
  const kind = CONTACT_KIND_LABELS[thread.contact.kind];
  return (
    <section className="flex h-full min-h-0 flex-col bg-card lg:overflow-hidden lg:rounded-2xl lg:border lg:border-forest/10">
      <header className="flex items-center justify-between gap-2 border-b border-forest/10 px-4 py-2.5 lg:gap-3">
        <div className="flex min-w-0 items-center">
          <BackToList />
          <div className="min-w-0">
            <h2 className="line-clamp-2 text-lg font-bold leading-snug">{thread.contact.name}</h2>
            <p className="flex flex-wrap gap-x-1.5 text-[13px] text-muted-foreground">
              <bdi className="tabular-nums">{thread.contact.localPhone}</bdi>
              {kind && <span>· {kind}</span>}
              <ConversationStatus state={thread.state} waitingSince={thread.waitingSince} now={now} />
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ContactLinks contact={thread.contact} />
          {(thread.state === "waiting" || thread.state === "staff") && (
            <HandledButton conversationId={thread.id} shownLastMessageId={thread.lastMessageId} />
          )}
        </div>
      </header>

      {thread.handoff && (
        <div className="mx-4 mt-3 max-h-[30%] shrink-0 overflow-y-auto rounded-xl border border-attention-border bg-attention px-3.5 py-2.5 text-sm">
          <p className="font-bold text-attention-ink">הועבר לצוות: {thread.handoff.reason}</p>
          {thread.handoff.summary && <p>{thread.handoff.summary}</p>}
        </div>
      )}

      {/* Newest first, laid out bottom up: the thread opens at the latest message. */}
      <ol className="flex min-h-0 flex-1 flex-col-reverse gap-2 overflow-y-auto px-4 py-4">
        {thread.messages.map((message, index) => {
          const day = dayLabel(message.sentAt, now);
          const older = thread.messages[index + 1];
          return (
            <Fragment key={message.id}>
              <Message message={message} />
              {(!older || dayLabel(older.sentAt, now) !== day) && (
                <li className="py-1 text-center text-[13px] font-medium text-muted-foreground">{day}</li>
              )}
            </Fragment>
          );
        })}
      </ol>

      <div className="shrink-0 border-t border-forest/10 px-4 py-3 max-lg:pb-[max(env(safe-area-inset-bottom),0.75rem)]">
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

function Message({ message }: { message: ThreadMessage }) {
  const ours = message.author !== "customer";
  const who = message.author === "staff" ? (message.staffName ?? AUTHOR_LABELS.staff) : AUTHOR_LABELS[message.author];
  return (
    <li
      className={cn(
        "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[15px] lg:max-w-[70%]",
        ours ? "self-end rounded-ee-sm bg-chip" : "self-start rounded-es-sm border border-forest/15 bg-card",
      )}
    >
      {who && <p className="text-[13px] font-bold">{who}</p>}
      <p>{messageText(message.kind, message.body)}</p>
      <p className="text-end text-xs tabular-nums text-muted-foreground">{israelClock(message.sentAt)}</p>
    </li>
  );
}
