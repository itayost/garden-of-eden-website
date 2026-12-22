"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface EntryEditorProps {
  label: string;
  initial: string;
  maxLength?: number;
  /** Whether an empty text may be saved. */
  mayBeEmpty?: boolean;
  /** Saves the trimmed text; true once saved, after which the caller closes the editor. */
  onSave: (text: string) => Promise<boolean>;
  onCancel: () => void;
}

/** A written entry open for editing, in its own row. */
export function EntryEditor({ label, initial, maxLength, mayBeEmpty = false, onSave, onCancel }: EntryEditorProps) {
  const [text, setText] = useState(initial);
  const [pending, startTransition] = useTransition();
  const trimmed = text.trim();

  return (
    <div className="space-y-2 pt-1">
      <Textarea
        autoFocus
        aria-label={label}
        rows={3}
        value={text}
        maxLength={maxLength}
        disabled={pending}
        onChange={(e) => setText(e.target.value)}
        // The cursor goes to the end of what is there.
        onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
      />
      <SaveCancel
        pending={pending}
        canSave={mayBeEmpty || trimmed !== ""}
        onSave={() =>
          startTransition(async () => {
            await onSave(trimmed);
          })
        }
        onCancel={onCancel}
      />
    </div>
  );
}

export function SaveCancel({
  pending,
  canSave,
  onSave,
  onCancel,
}: {
  pending: boolean;
  canSave: boolean;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button size="tap" className="lg:h-9 lg:rounded-md" onClick={onSave} disabled={pending || !canSave}>
        {pending ? "שומר..." : "שמירה"}
      </Button>
      <Button size="tap" variant="ghost" className="lg:h-9 lg:rounded-md" onClick={onCancel} disabled={pending}>
        ביטול
      </Button>
    </div>
  );
}
