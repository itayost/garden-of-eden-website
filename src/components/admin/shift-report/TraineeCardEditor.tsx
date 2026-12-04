"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { ChevronDown } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  TOP_WORK_TOPICS,
  WORK_TOPICS,
  emptyCard,
  type ShiftReportFormData,
  type TraineeCard,
  type WorkTopic,
} from "@/lib/validations/shift-report";
import { ChipToggle } from "./ChipToggle";

type Flag = "isNew" | "improved" | "video" | "praise";

const FLAGS: ReadonlyArray<{ key: Flag; label: string; mark: string }> = [
  { key: "isNew", label: "מתאמן חדש", mark: "חדש" },
  { key: "improved", label: "שיפור בולט", mark: "שיפור בולט" },
  { key: "video", label: "שלחתי וידאו להורה", mark: "וידאו" },
  { key: "praise", label: "שלחתי פרגון", mark: "פרגון" },
];

const TOP: readonly WorkTopic[] = TOP_WORK_TOPICS;
const MORE_COUNT = WORK_TOPICS.length - TOP.length;

function summaryOf(card: TraineeCard): string {
  if (card.topics.length === 0 && card.text.trim() === "") return "למלא";
  if (card.topics.length === 0) return "נכתב";
  return card.topics.length === 1 ? "נושא אחד" : `${card.topics.length} נושאים`;
}

interface TraineeCardEditorProps {
  form: UseFormReturn<ShiftReportFormData>;
  traineeId: string;
  name: string;
  position: string;
  open: boolean;
  onOpen: () => void;
  nextName: string | null;
  onNext: () => void;
}

/** One trainee's card: collapsed to a summary line, open to fill. Subscribed to its own card only. */
export const TraineeCardEditor = memo(function TraineeCardEditor({
  form,
  traineeId,
  name,
  position,
  open,
  onOpen,
  nextName,
  onNext,
}: TraineeCardEditorProps) {
  const card = (useWatch({ control: form.control, name: `cards.${traineeId}` }) as TraineeCard | undefined) ?? emptyCard();
  const [showAll, setShowAll] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const textId = `card-text-${traineeId}`;
  const praiseId = `card-praise-${traineeId}`;

  const set = useCallback(
    <K extends keyof TraineeCard>(key: K, value: TraineeCard[K]) => {
      form.setValue(`cards.${traineeId}.${key}`, value as never, { shouldDirty: true });
    },
    [form, traineeId],
  );

  const toggleTopic = (topic: WorkTopic) =>
    set("topics", card.topics.includes(topic) ? card.topics.filter((t) => t !== topic) : [...card.topics, topic]);

  const visibleTopics: readonly WorkTopic[] = showAll
    ? WORK_TOPICS
    : [...TOP, ...card.topics.filter((t) => !TOP.includes(t))];
  const marks = FLAGS.filter((f) => card[f.key]);

  // The card above closes as this one opens, so bring this one's top back into view.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const top = rootRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <div ref={rootRef} className={cn("scroll-mt-4 rounded-xl border bg-card", open && "ring-1 ring-primary/40")}>
      <button
        type="button"
        onClick={onOpen}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 p-3 text-start rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0">
          <span className="block font-semibold truncate">{name}</span>
          {!open && marks.length > 0 && (
            <span className="mt-1 flex flex-wrap gap-1">
              {marks.map((m) => (
                <span key={m.key} className="rounded-md bg-amber-500/15 px-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                  {m.mark}
                </span>
              ))}
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
          {open ? position : summaryOf(card)}
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div className="space-y-4 border-t p-3">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm text-muted-foreground">על מה עבדתם</legend>
            <div className="flex flex-wrap gap-1.5">
              {visibleTopics.map((topic) => (
                <ChipToggle key={topic} size="sm" pressed={card.topics.includes(topic)} onToggle={() => toggleTopic(topic)}>
                  {topic}
                </ChipToggle>
              ))}
              {!showAll && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="min-h-10 rounded-full border border-dashed px-3 py-1 text-sm text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  עוד {MORE_COUNT}
                </button>
              )}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label htmlFor={textId} className="text-sm text-muted-foreground">
              מה עשיתם ומה צריך לשפר
            </label>
            <Textarea
              id={textId}
              rows={3}
              value={card.text}
              onChange={(e) => set("text", e.target.value)}
              placeholder="למשל: ניתורים על רגל אחת, צריך לשפר את הנחיתה"
            />
          </div>

          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-2">
              {FLAGS.map((flag) => (
                <label
                  key={flag.key}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-sm",
                    card[flag.key] && "border-primary bg-primary/10 font-medium text-primary",
                  )}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    checked={card[flag.key]}
                    onChange={(e) => set(flag.key, e.target.checked)}
                  />
                  {flag.label}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">בכל שעת אימון: וידאו אחד ופרגון אחד</p>
          </div>

          {card.praise && (
            <div className="space-y-1.5">
              <label htmlFor={praiseId} className="text-sm text-muted-foreground">
                מה כתבת בפרגון
              </label>
              <Textarea
                id={praiseId}
                rows={2}
                value={card.praiseText}
                onChange={(e) => set("praiseText", e.target.value)}
              />
            </div>
          )}

          <Button type="button" variant="secondary" onClick={onNext} className="h-11 w-full">
            {nextName ? `הבא: ${nextName}` : "לכוכבי האימון"}
          </Button>
        </div>
      )}
    </div>
  );
});
