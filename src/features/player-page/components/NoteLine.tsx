import { TriangleAlert } from "lucide-react";
import type { TraineeNote } from "@/lib/utils/trainee-notes";
import { MARKED_NOTES, NOTE_LABELS, noteText } from "../lib/notes";
import { StateChip } from "./PlayerCard";

/** One note of a shift report: what kind it is, then its topics and text. Only what limits the next training is in colour. */
export function NoteLine({ note }: { note: TraineeNote }) {
  const text = noteText(note);
  if (MARKED_NOTES.has(note.type)) {
    return (
      <div className="space-y-1">
        <StateChip tone="attention">
          <TriangleAlert className="me-1 size-3.5" aria-hidden="true" />
          {NOTE_LABELS[note.type]}
        </StateChip>
        {text && <p className="max-w-[65ch] whitespace-pre-line break-words text-[14.5px]">{text}</p>}
      </div>
    );
  }
  return (
    <p className="max-w-[65ch] whitespace-pre-line break-words text-[14.5px]">
      <span className="font-semibold">{NOTE_LABELS[note.type]}</span>
      {text && `: ${text}`}
    </p>
  );
}
