"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils/date";
import { NOTE_COLOR_BG, type NoteColor } from "@/lib/validations/churned-customers";
import { ChurnedColorPicker } from "./ChurnedColorPicker";

interface RetentionNoteCellProps {
  note: string;
  noteColor: NoteColor;
  /** When the note, its colour or its trainer last changed; null when nothing was saved. */
  updatedAt: string | null;
  onSave: (note: string, noteColor: NoteColor) => Promise<void>;
}

/** The staff note of a retention row, on its colour: tap the text to write, the dot to change the colour. */
export function RetentionNoteCell({ note, noteColor, updatedAt, onSave }: RetentionNoteCellProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async (text: string, color: NoteColor) => {
    if (text !== note || color !== noteColor) {
      setSaving(true);
      try {
        await onSave(text, color);
      } finally {
        setSaving(false);
      }
    }
    setEditing(false);
  };

  if (editing) {
    return <NoteEditor note={note} noteColor={noteColor} saving={saving} onSave={save} onCancel={() => setEditing(false)} />;
  }

  const updated = updatedAt && (
    <span className="text-[13px] text-muted-foreground">עודכן {formatRelativeTime(updatedAt)}</span>
  );

  if (!note && noteColor === "none") {
    return (
      <div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-1 text-sm font-medium text-muted-foreground outline-none hover:text-forest focus-visible:ring-2 focus-visible:ring-ring xl:min-h-9"
        >
          <Plus className="size-4" aria-hidden="true" />
          הוסף הערה
        </button>
        {updated && <span className="block px-1">{updated}</span>}
      </div>
    );
  }

  return (
    <div className={cn("whitespace-normal rounded-xl px-2.5 py-1.5", NOTE_COLOR_BG[noteColor] || "bg-background")}>
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label={note ? `עריכת ההערה: ${note}` : "הוסף הערה"}
        className="block w-full whitespace-pre-wrap break-words rounded-md text-start text-sm leading-snug outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-xl:py-1"
      >
        {note || <span className="text-muted-foreground">הוסף הערה</span>}
      </button>
      <span className="flex items-center gap-1">
        <ChurnedColorPicker value={noteColor} onChange={(color) => void save(note, color)} disabled={saving} />
        {updated}
      </span>
    </div>
  );
}

function NoteEditor({
  note,
  noteColor,
  saving,
  onSave,
  onCancel,
}: {
  note: string;
  noteColor: NoteColor;
  saving: boolean;
  onSave: (note: string, noteColor: NoteColor) => Promise<void>;
  onCancel: () => void;
}) {
  const [text, setText] = useState(note);
  const [color, setColor] = useState<NoteColor>(noteColor);

  return (
    <div className="min-w-52 space-y-2 whitespace-normal">
      <Textarea
        autoFocus
        aria-label="הערה"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void onSave(text, color);
        }}
        rows={3}
        className="resize-none rounded-xl text-sm"
        disabled={saving}
      />
      <div className="flex items-center gap-1.5">
        <ChurnedColorPicker value={color} onChange={setColor} disabled={saving} />
        <Button
          type="button"
          className="ms-auto h-11 rounded-xl font-bold xl:h-9"
          onClick={() => void onSave(text, color)}
          disabled={saving}
        >
          {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
          שמור
        </Button>
        <Button type="button" variant="ghost" className="h-11 rounded-xl xl:h-9" onClick={onCancel} disabled={saving}>
          ביטול
        </Button>
      </div>
    </div>
  );
}
