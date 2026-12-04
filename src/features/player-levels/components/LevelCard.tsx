import { Zap } from "lucide-react";
import { multiplierLabel, type LevelCardView } from "../lib/level-card";
import { nextStepLine, pendingLine, streakLine, toNextLine, weekLine } from "../lib/copy";
import { LevelUpWatcher } from "./LevelUpWatcher";

/**
 * The Trainee's level: the number, the tier, the way to the next level as a
 * run down the pitch, the streak multiplier and this week's trainings.
 */
export function LevelCard({ view }: { view: LevelCardView }) {
  const { standing } = view;
  const percent = Math.round(standing.progress * 100);
  // The ball stays whole inside the bar at 0 and near 100.
  const ballAt = Math.min(96, Math.max(4, percent));
  const pending = pendingLine(view);
  const nextStep = nextStepLine(view);
  const weekDots = Array.from({ length: Math.max(view.weekTarget, view.weekTrained) }, (_, i) => i < view.weekTrained);

  return (
    <section
      aria-label="הרמה שלי"
      data-tour="level-card"
      className="flex flex-col gap-4 overflow-hidden rounded-2xl bg-forest px-4 pb-5 pt-3.5 text-[#f5f5f0]"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-[#b9cbb0]">הרמה שלי</span>
        <span className="flex items-center gap-1.5 rounded-full bg-brand-lime px-3 py-1.5 text-sm font-extrabold text-forest">
          <Zap className="h-4 w-4" strokeWidth={2.4} aria-hidden />
          מכפיל {multiplierLabel(view.multiplier)}
        </span>
      </div>

      <div className="flex items-end gap-3.5">
        <span className="font-display text-[96px] leading-[0.78] text-brand-lime">{standing.level}</span>
        <div className="flex flex-1 flex-col gap-1 pb-0.5">
          <span className="text-2xl font-extrabold leading-none">{standing.tier.labelHe}</span>
          <span className="text-sm text-[#b9cbb0]">{streakLine(view)}</span>
        </div>
        <div className="flex flex-col items-end pb-0.5">
          <span className="font-display text-3xl leading-[0.9] tabular-nums">{standing.total.toLocaleString("he-IL")}</span>
          <span className="text-[13px] text-[#b9cbb0]">נקודות</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div
          role="img"
          aria-label={`${percent} אחוז מהדרך לרמה ${standing.level + 1}`}
          className="relative h-11 overflow-hidden rounded-lg border border-[#2f6a33] bg-[repeating-linear-gradient(90deg,#17401a_0_26px,#1b4a1f_26px_52px)]"
        >
          <div className="absolute inset-y-0 start-0 bg-brand-lime/30" style={{ width: `${percent}%` }} />
          <div className="absolute inset-y-0 start-1/2 w-px bg-[#f5f5f0]/45" />
          <div className="absolute start-1/2 top-1/2 h-[22px] w-[22px] -translate-y-1/2 rounded-full border border-[#f5f5f0]/45 ltr:-translate-x-1/2 rtl:translate-x-1/2" />
          <div className="absolute inset-y-2.5 end-0 w-3 border border-e-0 border-[#f5f5f0]/60" />
          <div
            className="absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.45)] ltr:-translate-x-1/2 rtl:translate-x-1/2"
            style={{ insetInlineStart: `${ballAt}%` }}
          />
        </div>
        <p className="text-sm font-bold">{toNextLine(view)}</p>
      </div>

      <div className="flex flex-col gap-1.5 rounded-xl bg-[#142814] px-3.5 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold">{weekLine(view)}</span>
          <span className="flex gap-1.5" aria-hidden>
            {weekDots.map((done, i) => (
              <span
                key={i}
                className={done ? "h-3 w-3 rounded-full bg-brand-lime" : "h-3 w-3 rounded-full border border-[#f5f5f0]/50"}
              />
            ))}
          </span>
        </div>
        {nextStep && <p className="text-[13px] text-[#b9cbb0]">{nextStep}</p>}
        {pending && <p className="text-[13px] font-bold text-brand-lime">{pending}</p>}
      </div>

      <LevelUpWatcher level={standing.level} tier={standing.tier.labelHe} />
    </section>
  );
}
