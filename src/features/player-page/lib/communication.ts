import type { CommunicationNote } from "@/lib/actions/trainee-communication-log";
import { shortDateIn } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import type { LeadContactOutcome } from "@/types/leads";

/** A call staff documented in retention, under the trainee's or the parent's phone. */
export interface RetentionCall {
  readonly id: string;
  readonly outcome: LeadContactOutcome;
  readonly notes: string | null;
  readonly authorName: string | null;
  readonly createdAt: string;
  /** Who the call was about, as the retention list named them. */
  readonly traineeName: string;
}

interface EntryBase {
  readonly id: string;
  readonly at: string;
  readonly by: string;
}

export type CommunicationEntry =
  | (EntryBase & { readonly kind: "note"; readonly authorId: string; readonly text: string })
  | (EntryBase & {
      readonly kind: "call";
      readonly text: string | null;
      readonly outcome: LeadContactOutcome;
      /** Another child of the same parent the call was about; null for this trainee. */
      readonly about: string | null;
    });

const plainName = (name: string) => name.trim().replace(/\s+/g, " ");

/** What was said with the family, in one list: staff's notes and the retention calls, newest first. */
export function communicationEntries(
  notes: readonly CommunicationNote[],
  calls: readonly RetentionCall[],
  traineeName: string,
): CommunicationEntry[] {
  const entries: CommunicationEntry[] = [
    ...notes.map((note) => ({
      kind: "note" as const,
      id: note.id,
      at: note.created_at,
      by: note.author_name,
      authorId: note.author_id,
      text: note.content,
    })),
    ...calls.map((call) => ({
      kind: "call" as const,
      id: call.id,
      at: call.createdAt,
      by: call.authorName ?? "צוות",
      text: call.notes,
      outcome: call.outcome,
      about: plainName(call.traineeName) === plainName(traineeName) ? null : plainName(call.traineeName),
    })),
  ];
  return entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** "21.12 בשעה 16:40", in Israel time. */
export function entryTime(at: string, today: string): string {
  return `${shortDateIn(israelDateStr(at), today)} בשעה ${israelClock(at)}`;
}
