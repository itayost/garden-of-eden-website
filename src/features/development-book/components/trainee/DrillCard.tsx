import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  BookDrill,
  BookDrillCard,
  CardPhase,
  CardMetric,
  FailureStep,
} from "@/features/development-book/lib/types";
import { DrillDoneToggle } from "@/features/development-book/components/trainee/DrillDoneToggle";

// --- Failure Chain ---

interface FailureChainProps {
  steps: FailureStep[];
}

function FailureChain({ steps }: FailureChainProps) {
  if (steps.length === 0) return null;

  return (
    <section aria-labelledby="failure-chain-heading" className="space-y-3">
      <h2
        id="failure-chain-heading"
        className="text-[13px] font-bold text-muted-foreground"
      >
        שרשרת הכישלון
      </h2>
      <ol className="flex flex-col gap-2">
        {steps.map((step, index) => (
          <li key={step.id} className="flex items-start gap-3">
            <span
              className={cn(
                "shrink-0 mt-0.5 inline-flex items-center justify-center",
                "rounded-full w-5 h-5 text-[10px] font-extrabold",
                step.isFinal
                  ? "bg-destructive/10 text-destructive border border-destructive/30"
                  : "bg-muted text-muted-foreground border border-border"
              )}
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <span
              className={cn(
                "text-sm leading-relaxed",
                step.isFinal ? "text-destructive font-semibold" : "text-muted-foreground"
              )}
            >
              {step.textHe}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// --- Phase Card ---

interface PhaseCardProps {
  phase: CardPhase;
}

function PhaseCard({ phase }: PhaseCardProps) {
  return (
    <div className="rounded-2xl border border-forest/10 bg-card text-forest overflow-hidden">
      {/* Phase header */}
      <div className="flex items-start gap-4 px-4 py-3 border-b border-forest/10 bg-chip/60">
        {phase.number !== null && (
          <span className="font-display text-[28px] text-forest leading-none shrink-0 tabular-nums">
            {String(phase.number).padStart(2, "0")}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-bold text-sm text-foreground leading-tight">{phase.nameHe}</p>
          {phase.subtitleHe && (
            <p className="text-[11px] text-muted-foreground mt-0.5">{phase.subtitleHe}</p>
          )}
        </div>
      </div>

      {/* Phase body */}
      {phase.points.length > 0 && (
        <div className="px-4 py-3 space-y-2">
          <ul className="flex flex-col gap-2">
            {phase.points.map((point) => (
              <li key={point.id} className="flex items-start gap-2">
                <span
                  className="shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full bg-forest"
                  aria-hidden="true"
                />
                <span className="text-xs text-muted-foreground leading-relaxed">
                  {point.textHe}
                </span>
              </li>
            ))}
          </ul>

          {phase.drillNoteHe && (
            <div className="mt-3 rounded-xl bg-chip px-3 py-2">
              <p className="text-[11px] text-forest leading-relaxed">{phase.drillNoteHe}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// --- Metrics Table ---

interface MetricsTableProps {
  metrics: CardMetric[];
}

function MetricsTable({ metrics }: MetricsTableProps) {
  if (metrics.length === 0) return null;

  return (
    <section aria-labelledby="metrics-heading" className="space-y-3">
      <h2
        id="metrics-heading"
        className="text-[13px] font-bold text-muted-foreground"
      >
        מדדי הצלחה — 6 שבועות
      </h2>
      <div className="rounded-2xl border border-forest/10 bg-card overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-chip border-b border-forest/10">
              <th className="px-3 py-2.5 text-start font-bold text-muted-foreground">מדד</th>
              <th className="px-3 py-2.5 text-start font-bold text-muted-foreground">לפני</th>
              <th className="px-3 py-2.5 text-start font-bold text-forest">יעד</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((metric, index) => (
              <tr
                key={metric.id}
                className={cn(
                  "border-b border-border last:border-b-0",
                  index % 2 === 0 ? "bg-card" : "bg-muted/20"
                )}
              >
                <td className="px-3 py-2.5 font-semibold text-foreground">{metric.labelHe}</td>
                <td className="px-3 py-2.5 text-muted-foreground">{metric.beforeHe ?? "—"}</td>
                <td className="px-3 py-2.5 text-forest font-bold">
                  {metric.targetHe ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// --- Premium Card View ---

interface PremiumCardProps {
  drill: BookDrill;
  card: BookDrillCard;
  isDone: boolean;
}

function PremiumCard({ drill, card, isDone }: PremiumCardProps) {
  return (
    <article className="space-y-6" dir="rtl">
      {/* Back nav */}
      <div>
        <Link
          href="/dashboard/book"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted-foreground transition-colors hover:text-forest"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ספר פיתוח שחקן
        </Link>
      </div>

      {/* Card header */}
      <header className="space-y-1">
        {card.situationLabelHe && (
          <p className="text-[13px] font-bold text-muted-foreground">
            {card.situationLabelHe}
          </p>
        )}
        <div className="flex items-start gap-3">
          <h1 className="text-[28px] font-extrabold text-forest leading-tight flex-1">
            {drill.nameHe ?? drill.nameEn ?? "תרגיל"}
          </h1>
          <div className="shrink-0 pt-1">
            <DrillDoneToggle drillId={drill.id} initialDone={isDone} />
          </div>
        </div>
        {card.subtitleHe && (
          <p className="text-sm text-muted-foreground leading-relaxed">{card.subtitleHe}</p>
        )}

        {/* Meta badges */}
        {(card.ageMinLabel || card.levelLabel) && (
          <div className="flex flex-wrap gap-2 pt-1">
            {card.ageMinLabel && (
              <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-chip text-forest">
                {card.ageMinLabel}
              </span>
            )}
            {card.levelLabel && (
              <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-attention-chip text-attention-ink">
                {card.levelLabel}
              </span>
            )}
          </div>
        )}
      </header>

      {/* Failure chain */}
      {card.failureSteps.length > 0 && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <FailureChain steps={card.failureSteps} />
        </div>
      )}

      {/* Training protocol phases */}
      {card.phases.length > 0 && (
        <section aria-labelledby="protocol-heading" className="space-y-3">
          <h2 id="protocol-heading" className="text-base font-extrabold text-forest">
            פרוטוקול האימון — {card.phases.length} שלבים
          </h2>
          <div className="flex flex-col gap-3">
            {card.phases.map((phase) => (
              <PhaseCard key={phase.id} phase={phase} />
            ))}
          </div>
        </section>
      )}

      {/* Golden rule */}
      {card.goldenRuleHe && (
        <div className="rounded-2xl border border-attention-border bg-attention p-5 text-center text-attention-ink">
          <p className="text-[13px] font-bold text-muted-foreground mb-2">
            חוק הזהב — Garden of Eden
          </p>
          <blockquote className="text-base font-bold leading-relaxed">
            {card.goldenRuleHe}
          </blockquote>
        </div>
      )}

      {/* Metrics table */}
      <MetricsTable metrics={card.metrics} />
    </article>
  );
}

// --- Basic Drill Fallback View ---

interface BasicDrillViewProps {
  drill: BookDrill;
  isDone: boolean;
}

function BasicDrillView({ drill, isDone }: BasicDrillViewProps) {
  return (
    <article className="space-y-5" dir="rtl">
      {/* Back nav */}
      <div>
        <Link
          href="/dashboard/book"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted-foreground transition-colors hover:text-forest"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ספר פיתוח שחקן
        </Link>
      </div>

      {/* Header */}
      <header className="space-y-1">
        <div className="flex items-start gap-3">
          <h1 className="text-[28px] font-extrabold text-forest leading-tight flex-1">
            {drill.nameHe ?? drill.nameEn ?? "תרגיל"}
          </h1>
          <div className="shrink-0 pt-1">
            <DrillDoneToggle drillId={drill.id} initialDone={isDone} />
          </div>
        </div>
        {(drill.muscles.length > 0 || drill.muscleHe || drill.setsHe) && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {drill.muscles.length > 0
              ? drill.muscles.map((m) => (
                  <span
                    key={m.id}
                    className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold bg-chip text-forest"
                  >
                    {m.emoji ? `${m.emoji} ${m.nameHe}` : m.nameHe}
                  </span>
                ))
              : drill.muscleHe && (
                  <span className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold bg-chip text-forest">
                    {drill.muscleHe}
                  </span>
                )}
            {drill.setsHe && (
              <span className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold bg-attention-chip text-attention-ink">
                {drill.setsHe}
              </span>
            )}
          </div>
        )}
      </header>

      {/* Content */}
      <div className="rounded-2xl border border-forest/10 bg-card text-forest p-5 space-y-4">
        {drill.howHe && (
          <div className="space-y-1">
            <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
              איך
            </p>
            <p className="text-sm text-foreground leading-relaxed">{drill.howHe}</p>
          </div>
        )}

        {drill.whyHe && (
          <div className="space-y-1 border-t border-border pt-4">
            <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
              למה
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">{drill.whyHe}</p>
          </div>
        )}

        {drill.connectHe && (
          <div className="space-y-1 border-t border-border pt-4">
            <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
              קשר למשחק
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">{drill.connectHe}</p>
          </div>
        )}
      </div>

      {/* Coming soon note */}
      <div className="rounded-2xl border border-dashed border-forest/15 px-4 py-3 text-center">
        <p className="text-xs text-muted-foreground">כרטיס מפורט בקרוב</p>
      </div>
    </article>
  );
}

// --- Public export ---

interface DrillCardProps {
  drill: BookDrill;
  card: BookDrillCard | null;
  isDone: boolean;
}

export function DrillCard({ drill, card, isDone }: DrillCardProps) {
  if (card !== null) {
    return <PremiumCard drill={drill} card={card} isDone={isDone} />;
  }
  return <BasicDrillView drill={drill} isDone={isDone} />;
}
