"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  addCommunicationNote,
  deleteCommunicationNote,
  editCommunicationNote,
} from "@/lib/actions/trainee-communication-log";
import { israelToday } from "@/lib/utils/tasks";
import { MAX_NOTE_LENGTH } from "@/lib/validations/communication-log";
import { LEAD_OUTCOME_LABELS } from "@/types/leads";
import { getCommunicationHistoryAction, type CommunicationHistory } from "../lib/actions/communication-history";
import { entryTime, type CommunicationEntry } from "../lib/communication";
import { EntryEditor, SaveCancel } from "./EntryEditor";
import { EntryMenu } from "./EntryMenu";
import { PlayerCard, StateChip } from "./PlayerCard";

/** Entries shown before "הצגת הכל". */
const ENTRIES = 5;

type ReadHistory = CommunicationHistory | { error: string };

async function readHistory(traineeId: string): Promise<ReadHistory> {
  try {
    const result = await getCommunicationHistoryAction(traineeId);
    return "error" in result ? result : result.data;
  } catch (error) {
    console.error("Communication history failed:", error);
    return { error: "שגיאה בטעינת היסטוריית התקשורת" };
  }
}

interface CommunicationCardProps {
  traineeId: string;
  currentUserId: string;
  isAdmin: boolean;
  className?: string;
}

/**
 * What was said with the family: staff write it here, and the calls documented
 * in retention are listed with it. Read when the tab is first opened.
 */
export function CommunicationCard({ traineeId, currentUserId, isAdmin, className }: CommunicationCardProps) {
  const [history, setHistory] = useState<ReadHistory | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    let left = false;
    void readHistory(traineeId).then((read) => {
      if (!left) setHistory(read);
    });
    return () => {
      left = true;
    };
  }, [traineeId]);

  const ready = history && !("error" in history) ? history : null;
  const entries = ready?.entries ?? [];
  const visible = showAll ? entries : entries.slice(0, ENTRIES);
  const today = israelToday();

  /** Changes the list the way the server just did, without reading it again. */
  const change = (next: (entries: readonly CommunicationEntry[]) => CommunicationEntry[]) =>
    setHistory((prev) => (prev && !("error" in prev) ? { ...prev, entries: next(prev.entries) } : prev));

  const add = async (text: string) => {
    try {
      const { data, error } = await addCommunicationNote(traineeId, text);
      if (!data) {
        toast.error(error ?? "שגיאה בשמירת ההערה");
        return false;
      }
      const entry: CommunicationEntry = {
        kind: "note",
        id: data.id,
        at: data.created_at,
        by: data.author_name,
        authorId: data.author_id,
        text: data.content,
      };
      if (ready) change((prev) => [entry, ...prev]);
      else setHistory(await readHistory(traineeId));
      toast.success("השיחה תועדה");
      return true;
    } catch {
      toast.error("שגיאה בשמירת ההערה");
      return false;
    }
  };

  const save = async (id: string, text: string) => {
    try {
      const result = await editCommunicationNote(id, traineeId, text);
      if (result.error) {
        toast.error(result.error);
        return false;
      }
      change((prev) => prev.map((entry) => (entry.kind === "note" && entry.id === id ? { ...entry, text } : entry)));
      toast.success("השינוי נשמר");
      setEditing(null);
      return true;
    } catch {
      toast.error("שגיאה בשמירת ההערה");
      return false;
    }
  };

  return (
    <PlayerCard title="היסטוריית תקשורת" className={className}>
      <NewEntry onAdd={add} />

      {history === null ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : "error" in history ? (
        <p role="alert" className="text-sm text-destructive">
          {history.error}
        </p>
      ) : (
        <>
          {history.callsFailed && (
            <p className="text-sm text-muted-foreground">לא הצלחנו לקרוא את שיחות השימור, ייתכן שחסרות כאן שיחות</p>
          )}
          {entries.length === 0 && !history.callsFailed && (
            <p className="text-sm text-muted-foreground">עוד לא תועדה שיחה</p>
          )}
          {entries.length > 0 && (
            <ul className="-my-1 divide-y divide-forest/10">
              {visible.map((entry) => {
                const when = `${entry.by} · ${entryTime(entry.at, today)}`;
                const isOwn = entry.kind === "note" && entry.authorId === currentUserId;
                return (
                  <li key={`${entry.kind}:${entry.id}`} className="flex items-center gap-2.5 py-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[13px] text-muted-foreground">{when}</p>
                      {entry.kind === "call" && (
                        <p className="flex flex-wrap gap-1.5">
                          <StateChip>שיחת שימור</StateChip>
                          <StateChip>{LEAD_OUTCOME_LABELS[entry.outcome]}</StateChip>
                        </p>
                      )}
                      {entry.kind === "call" && entry.about && (
                        <p className="text-[13px] text-muted-foreground">השיחה הייתה על {entry.about}</p>
                      )}
                      {editing === entry.id ? (
                        <EntryEditor
                          label={`עריכה, ${when}`}
                          initial={entry.text ?? ""}
                          maxLength={MAX_NOTE_LENGTH}
                          onSave={(text) => save(entry.id, text)}
                          onCancel={() => setEditing(null)}
                        />
                      ) : (
                        entry.text && <p className="whitespace-pre-line break-words text-[14.5px]">{entry.text}</p>
                      )}
                    </div>
                    {entry.kind === "note" && (isOwn || isAdmin) && editing !== entry.id && (
                      <EntryMenu
                        name={when}
                        onEdit={isOwn ? () => setEditing(entry.id) : undefined}
                        onDelete={() => setDeleting(entry.id)}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {entries.length > ENTRIES && (
            <Button variant="outline" className="h-11 w-full lg:h-10" onClick={() => setShowAll((all) => !all)}>
              {showAll ? "הצגת פחות" : `הצגת הכל (${entries.length})`}
            </Button>
          )}
        </>
      )}

      {deleting && (
        <DeleteConfirmDialog
          title="מחיקת תיעוד"
          description="התיעוד יימחק מהיסטוריית התקשורת. אי אפשר לשחזר אותו."
          confirmLabel="מחיקה"
          successMessage="התיעוד נמחק"
          errorMessage="שגיאה במחיקת ההערה"
          onDelete={() => deleteCommunicationNote(deleting, traineeId)}
          onSuccess={() => change((prev) => prev.filter((entry) => entry.kind !== "note" || entry.id !== deleting))}
          onClose={() => setDeleting(null)}
        />
      )}
    </PlayerCard>
  );
}

/** One line until it is tapped, then a text box with its buttons. */
function NewEntry({ onAdd }: { onAdd: (text: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const trimmed = text.trim();

  const close = () => {
    setText("");
    setOpen(false);
  };

  return (
    <div className="space-y-2">
      <Textarea
        aria-label="תיעוד שיחה חדשה"
        placeholder="מה סוכם, ועם מי?"
        rows={open ? 3 : 1}
        value={text}
        maxLength={MAX_NOTE_LENGTH}
        disabled={pending}
        onFocus={() => setOpen(true)}
        onChange={(e) => setText(e.target.value)}
        className={open ? "min-h-24" : "min-h-11 resize-none py-2.5 lg:min-h-10 lg:py-2"}
      />
      {open && (
        <SaveCancel
          pending={pending}
          canSave={trimmed !== ""}
          onSave={() =>
            startTransition(async () => {
              if (await onAdd(trimmed)) close();
            })
          }
          onCancel={close}
        />
      )}
    </div>
  );
}
