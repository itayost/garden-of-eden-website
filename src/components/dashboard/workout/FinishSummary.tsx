"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { finishSessionAction } from "@/lib/actions/trainee-workout-done";
import { cn } from "@/lib/utils";
import { MAX_SESSION_MINUTES, MAX_SUMMARY_COMMENT } from "@/lib/validations/session-summary";

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const STEP_MINUTES = 5;
/** Where the first tap on minus or plus lands. */
const USUAL_MINUTES = 45;

/** One question from 1 to 10, nothing picked until the player picks. */
function Scale({
  legend,
  low,
  high,
  value,
  onChange,
}: {
  legend: string;
  low: string;
  high: string;
  value: number | null;
  onChange: (score: number) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{legend}</legend>
      <div dir="rtl" className="grid grid-cols-10 gap-1">
        {SCORES.map((score) => (
          <button
            key={score}
            type="button"
            aria-pressed={score === value}
            onClick={() => onChange(score)}
            className={cn(
              "h-11 rounded-lg text-[15px] tabular-nums outline-none ring-inset focus-visible:ring-[3px] focus-visible:ring-ring",
              score === value ? "bg-chip font-extrabold ring-2 ring-forest" : "bg-white font-medium ring-1 ring-forest/15",
            )}
          >
            {score}
          </button>
        ))}
      </div>
      <p className="mt-1.5 flex justify-between text-[13px] text-muted-foreground">
        <span>{low}</span>
        <span>{high}</span>
      </p>
    </fieldset>
  );
}

/** The end of the workout, in its place on the page: three questions that go to the coach as the post-workout form. */
export function FinishSummary({
  sessionId,
  line,
  onBack,
  onDone,
}: {
  sessionId: string;
  /** "5 תרגילים · יום ראשון, 27.12" */
  line: string;
  onBack: () => void;
  onDone: () => void;
}) {
  const [difficulty, setDifficulty] = useState<number | null>(null);
  const [satisfaction, setSatisfaction] = useState<number | null>(null);
  const [minutes, setMinutes] = useState("");
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const ready = difficulty !== null && satisfaction !== null;

  const stepMinutes = (delta: number) => {
    const next = minutes === "" ? USUAL_MINUTES : Number(minutes) + delta;
    setMinutes(String(Math.min(Math.max(next, STEP_MINUTES), MAX_SESSION_MINUTES)));
  };

  const send = async () => {
    if (!ready) return;
    setSending(true);
    try {
      const result = await finishSessionAction({
        sessionId,
        difficulty,
        satisfaction,
        minutes: minutes === "" ? null : Number(minutes),
        comment,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      onDone();
    } catch {
      toast.error("שגיאה בשליחת הסיכום");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 pb-24 text-forest md:pb-0">
      <div>
        <h2 className="text-2xl font-extrabold">כל הכבוד, סיימת הכול</h2>
        <p className="text-sm text-muted-foreground">{line}</p>
      </div>

      <div className="space-y-5 rounded-2xl border border-forest/10 bg-card p-4">
        <Scale legend="כמה קשה היה?" low="קל מאוד" high="קשה מאוד" value={difficulty} onChange={setDifficulty} />
        <Scale legend="כמה אהבת את האימון?" low="לא אהבתי" high="אהבתי מאוד" value={satisfaction} onChange={setSatisfaction} />

        <div className="space-y-2">
          <Label htmlFor="summary-minutes" className="text-base font-bold">
            כמה דקות התאמנת?
          </Label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="soft" size="icon" className="size-12 rounded-xl" onClick={() => stepMinutes(-STEP_MINUTES)} aria-label="פחות 5 דקות">
              <Minus />
            </Button>
            <Input
              id="summary-minutes"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_SESSION_MINUTES}
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
              className="h-12 flex-1 rounded-xl text-center text-lg font-bold tabular-nums md:text-lg [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <Button type="button" variant="soft" size="icon" className="size-12 rounded-xl" onClick={() => stepMinutes(STEP_MINUTES)} aria-label="עוד 5 דקות">
              <Plus />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="summary-comment" className="text-base font-bold">
            משהו שהמאמן צריך לדעת?
          </Label>
          <Textarea
            id="summary-comment"
            rows={3}
            maxLength={MAX_SUMMARY_COMMENT}
            placeholder="כאב, קושי בתרגיל, מה היה טוב"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
        </div>
      </div>

      <p className="text-[13px] text-muted-foreground">נשלח למאמן כשאלון אחרי אימון, אין צורך למלא עוד טופס.</p>
      <Button type="button" variant="ghost" onClick={onBack} disabled={sending}>
        <ArrowRight />
        חזרה לתרגילים
      </Button>

      <div className="fixed inset-x-0 bottom-16 z-40 bg-gradient-to-t from-background via-background/95 to-transparent px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-6 md:static md:bg-none md:p-0">
        <Button variant="brand" size="tap" className="h-12 w-full text-base" onClick={send} disabled={!ready || sending}>
          {sending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
          {ready ? "שליחה וסיום" : "סמנו את שתי השאלות"}
        </Button>
      </div>
    </div>
  );
}
