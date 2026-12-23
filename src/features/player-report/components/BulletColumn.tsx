"use client";

import { useState } from "react";
import { Pencil, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BulletItem } from "../lib/utils/report-draft";

interface BulletColumnProps {
  title: string;
  items: readonly BulletItem[];
  onChange: (items: readonly BulletItem[]) => void;
  testIdPrefix: string;
}

const NEW = "new";

/** One of the file's three lists: a line is read, and opens for editing when asked. */
export function BulletColumn({ title, items, onChange, testIdPrefix }: BulletColumnProps) {
  /** The line open for editing, or "new" for one being added. */
  const [editing, setEditing] = useState<string | null>(null);

  const keep = (text: string) => {
    onChange(
      editing === NEW
        ? [...items, { id: crypto.randomUUID(), text }]
        : items.map((item) => (item.id === editing ? { ...item, text } : item)),
    );
    setEditing(null);
  };

  return (
    <section data-testid={`bullet-section-${testIdPrefix}`} className="min-w-0">
      <h3 className="text-sm font-bold">{title}</h3>
      <ul className="divide-y divide-forest/10">
        {items.map((item) => (
          <li key={item.id} className="py-1">
            {editing === item.id ? (
              <LineEditor label={title} initial={item.text} onKeep={keep} onCancel={() => setEditing(null)} />
            ) : (
              <div className="flex items-start gap-1">
                <span className="min-w-0 flex-1 break-words py-2 text-[14.5px]">{item.text}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 shrink-0 lg:size-9"
                  onClick={() => setEditing(item.id)}
                  aria-label={`עריכה: ${item.text}`}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 shrink-0 lg:size-9"
                  onClick={() => onChange(items.filter((other) => other.id !== item.id))}
                  aria-label={`הסרה: ${item.text}`}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing === NEW ? (
        <LineEditor
          label={title}
          initial=""
          onKeep={keep}
          onCancel={() => setEditing(null)}
          testId={`${testIdPrefix}-add-input`}
        />
      ) : (
        <Button
          variant="ghost"
          className="h-11 px-2 font-bold lg:h-9"
          onClick={() => setEditing(NEW)}
          data-testid={`${testIdPrefix}-add-button`}
        >
          <Plus aria-hidden="true" />
          הוספה
        </Button>
      )}
    </section>
  );
}

function LineEditor({
  label,
  initial,
  onKeep,
  onCancel,
  testId,
}: {
  label: string;
  initial: string;
  onKeep: (text: string) => void;
  onCancel: () => void;
  testId?: string;
}) {
  const [text, setText] = useState(initial);
  const trimmed = text.trim();
  return (
    <form
      className="space-y-2 py-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (trimmed) onKeep(trimmed);
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <Input
        autoFocus
        aria-label={label}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="h-11 rounded-xl lg:h-10"
        data-testid={testId}
      />
      <div className="flex gap-2">
        <Button type="submit" className="h-11 rounded-xl font-bold lg:h-9" disabled={!trimmed}>
          אישור
        </Button>
        <Button type="button" variant="ghost" className="h-11 rounded-xl lg:h-9" onClick={onCancel}>
          ביטול
        </Button>
      </div>
    </form>
  );
}
