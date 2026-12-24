import Link from "next/link";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { cn } from "@/lib/utils";
import type { TaskCall } from "../lib/types";

/**
 * People to call, each with the hour and a call button. The call goes through
 * CallLink, so 10 minutes later the app asks to document it, and that is what
 * takes the lead off this list.
 */
export function TaskCalls({ id, calls, hidden }: { id: string; calls: readonly TaskCall[]; hidden: boolean }) {
  return (
    <ul id={id} hidden={hidden} className="mt-1 divide-y divide-forest/10">
      {calls.map((call) => (
        <li key={call.leadId} className="flex items-center gap-3 py-2.5">
          <div
            className={cn(
              "w-[68px] shrink-0 text-[14.5px] font-bold leading-snug tabular-nums",
              call.late && "text-destructive",
            )}
          >
            {call.when.map((part) => (
              <span key={part} className="block">
                {part}
              </span>
            ))}
            {call.late && <span className="sr-only">באיחור</span>}
          </div>
          <div className="min-w-0 flex-1">
            <Link
              href={call.href}
              className="text-[15px] font-bold underline underline-offset-[3px] [overflow-wrap:anywhere]"
            >
              {call.name}
            </Link>
            {call.detail && (
              <p className="text-[13.5px] text-muted-foreground [overflow-wrap:anywhere]">{call.detail}</p>
            )}
          </div>
          <CallLink
            variant="icon"
            target={{ kind: "lead", leadId: call.leadId }}
            phone={call.phone}
            contactName={call.name}
            className="sm:hidden"
          />
          <CallLink
            variant="button"
            target={{ kind: "lead", leadId: call.leadId }}
            phone={call.phone}
            contactName={call.name}
            className="max-sm:hidden"
          />
        </li>
      ))}
    </ul>
  );
}
