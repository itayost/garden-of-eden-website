"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GENDERS, GENDER_LABELS, type Gender } from "@/lib/profile/gender";
import { cn } from "@/lib/utils";
import { isTextProblem, LENGTH_FACTOR, PARENT_TARGET_WORDS, PLAYER_TARGET_WORDS } from "../../lib/guardrails";
import type { ReportDetail } from "../../lib/queries/queue";
import { wordCount } from "../../lib/queue-view";
import type { ReportAudience } from "../../lib/report-token";

const TEXT_MAX = 2000;

/** "92 מילים", and past the target what it is, amber; red past what the guardrails hold. */
export function WordCount({ text, target }: { text: string; target: number }) {
  const count = wordCount(text);
  const tone =
    count > target * LENGTH_FACTOR
      ? "font-semibold text-destructive"
      : count > target
        ? "font-semibold text-attention-ink"
        : "text-muted-foreground";
  return (
    <span className={cn("text-[13px] tabular-nums", tone)}>
      {count} מילים{count > target && `, היעד ${target}`}
    </span>
  );
}

interface AudienceTabsProps {
  audience: ReportAudience;
  onPick: (audience: ReportAudience) => void;
  report: Pick<ReportDetail, "playerText" | "parentText">;
}

/** Whose text is on screen, each with its length; a text past its target says so under the tabs. */
export function AudienceTabs({ audience, onPick, report }: AudienceTabsProps) {
  const texts = [
    { who: "player", label: "לשחקן", text: report.playerText ?? "", target: PLAYER_TARGET_WORDS },
    { who: "parent", label: "להורה", text: report.parentText ?? "", target: PARENT_TARGET_WORDS },
  ] as const;
  const long = texts.filter(({ text, target }) => wordCount(text) > target);
  return (
    <div className="space-y-2">
      <div role="group" aria-label="הטקסט שמוצג" className="grid grid-cols-2 gap-1 rounded-xl border border-forest/15 p-1">
        {texts.map(({ who, label, text }) => (
          <button
            key={who}
            type="button"
            aria-pressed={audience === who}
            onClick={() => onPick(who)}
            className={cn(
              "min-h-10 rounded-lg px-2 text-sm font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring lg:min-h-9",
              audience === who ? "bg-forest text-brand-lime" : "font-medium hover:bg-chip/60",
            )}
          >
            {label}
            {text !== "" && `, ${wordCount(text)} מילים`}
          </button>
        ))}
      </div>
      {long.map(({ who, label, text, target }) => (
        <p key={who} className="text-[13px]">
          {label}: <WordCount text={text} target={target} />
        </p>
      ))}
    </div>
  );
}

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  target: number;
  onChange: (value: string) => void;
}

/** One text in edit mode, with its word count against the target. */
export function TextField({ id, label, value, target, onChange }: TextFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        <WordCount text={value} target={target} />
      </div>
      <Textarea
        id={id}
        value={value}
        maxLength={TEXT_MAX}
        rows={9}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-48 rounded-xl text-base leading-relaxed"
      />
    </div>
  );
}

/** Why the report stopped: what has to be fixed, or what a person has to look at. */
export function HoldReasons({ reasons }: { reasons: ReportDetail["holdReasons"] }) {
  if (reasons.length === 0) return null;
  return (
    <div role="status" className="flex gap-3 rounded-2xl border border-attention-border bg-attention px-4 py-3 text-[15px]">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-attention-ink" aria-hidden="true" />
      <div className="min-w-0 space-y-0.5">
        <p className="font-bold text-attention-ink">הדוח מעוכב</p>
        <ul className="space-y-0.5">
          {reasons.map((reason, index) => (
            <li key={index}>{reason.text}</li>
          ))}
        </ul>
        {reasons.some(isTextProblem) && (
          <p className="pt-1 text-[13.5px]">אפשר לאשר אחרי תיקון: עורכים את הטקסט ושומרים, או בוחרים כתיבה מחדש.</p>
        )}
      </div>
    </div>
  );
}

/** What "התגעגענו" says: no model writes it, so it is only shown, and can be held. */
export function MissedYouPreview({ firstName }: { firstName: string }) {
  return (
    <div className="space-y-3 text-[15px]">
      <div className="rounded-2xl bg-chip/60 p-4">
        <p className="mb-1 text-[13px] text-muted-foreground">לשחקן, בדשבורד</p>
        <p className="font-bold">התגעגענו אליך, {firstName}!</p>
        <p>מחכים לראות אותך באימון הבא</p>
      </div>
      <p className="text-muted-foreground">להורה נשלחת הודעת וואטסאפ קבועה עם השם הפרטי של {firstName}.</p>
    </div>
  );
}

interface GenderPickerProps {
  busy: string | null;
  locked: boolean;
  onPick: (gender: Gender) => void;
}

/** בן / בת for a report held for a missing gender: the pick writes the report. */
export function GenderPicker({ busy, locked, onPick }: GenderPickerProps) {
  return (
    <div className="space-y-3">
      <p className="text-[15px]">כדי לכתוב את הדוח צריך לבחור. הבחירה נשמרת בכרטיס השחקן, והטקסט נכתב מיד.</p>
      <div className="flex gap-2">
        {GENDERS.map((gender) => (
          <Button
            key={gender}
            type="button"
            size="tap"
            variant="outline"
            className="flex-1 font-bold shadow-none lg:max-w-40"
            disabled={locked}
            onClick={() => onPick(gender)}
          >
            {busy === `gender-${gender}` && <Loader2 className="animate-spin" aria-hidden="true" />}
            {GENDER_LABELS[gender]}
          </Button>
        ))}
      </div>
    </div>
  );
}
