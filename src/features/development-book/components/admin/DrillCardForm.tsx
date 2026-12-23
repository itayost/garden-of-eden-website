"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { FoldSection } from "@/components/admin/lists/FoldSection";
import { SaveBar } from "@/components/admin/lists/SaveBar";
import { AreaField, TextField } from "@/components/admin/lists/TextFields";
import {
  saveFailureSteps,
  saveMetrics,
  savePhases,
  updateDrill,
  upsertDrillCard,
} from "@/features/development-book/lib/actions/admin-book-drills";
import type { BookDrill, BookDrillCard, CardMetric, CardPhase, FailureStep } from "@/features/development-book/lib/types";
import { confirmLeaving, useUnsavedWarning } from "@/hooks/useUnsavedWarning";
import { DrillPhasesEditor, type PhasePointRow, type PhaseRow } from "./DrillPhasesEditor";
import { RepeatableRows } from "./RepeatableRows";

// ---------------------------------------------------------------------------
// Row shapes for RepeatableRows
// ---------------------------------------------------------------------------

interface FailureStepRow extends Record<string, unknown> {
  text_he: string;
  is_final: boolean;
}

interface MetricRow extends Record<string, unknown> {
  label_he: string;
  before_he: string;
  target_he: string;
}

// ---------------------------------------------------------------------------
// Column defs
// ---------------------------------------------------------------------------

const FAILURE_STEP_COLUMNS = [
  { key: "text_he" as const, labelHe: "טקסט", type: "textarea" as const },
  { key: "is_final" as const, labelHe: "סופי", type: "checkbox" as const },
];

const METRIC_COLUMNS = [
  { key: "label_he" as const, labelHe: "תווית" },
  { key: "before_he" as const, labelHe: "לפני" },
  { key: "target_he" as const, labelHe: "יעד" },
];

// ---------------------------------------------------------------------------
// Converters: domain types → form row types
// ---------------------------------------------------------------------------

function failureStepToRow(step: FailureStep): FailureStepRow {
  return {
    text_he: step.textHe,
    is_final: step.isFinal,
  };
}

function metricToRow(metric: CardMetric): MetricRow {
  return {
    label_he: metric.labelHe,
    before_he: metric.beforeHe ?? "",
    target_he: metric.targetHe ?? "",
  };
}

function phaseToFormRow(phase: CardPhase): PhaseRow {
  return {
    number: phase.number !== null ? String(phase.number) : "",
    name_he: phase.nameHe,
    subtitle_he: phase.subtitleHe ?? "",
    drill_note_he: phase.drillNoteHe ?? "",
    points: phase.points.map((pt) => ({ text_he: pt.textHe }) as PhasePointRow),
  };
}

// ---------------------------------------------------------------------------
// New row factories
// ---------------------------------------------------------------------------

function newFailureStepRow(): FailureStepRow {
  return { text_he: "", is_final: false };
}

function newMetricRow(): MetricRow {
  return { label_he: "", before_he: "", target_he: "" };
}

// ---------------------------------------------------------------------------
// Form state
// ---------------------------------------------------------------------------

const drillValues = (drill: BookDrill) => ({
  name_he: drill.nameHe ?? "",
  name_en: drill.nameEn ?? "",
  muscle_he: drill.muscleHe ?? "",
  sets_he: drill.setsHe ?? "",
  how_he: drill.howHe ?? "",
  why_he: drill.whyHe ?? "",
  connect_he: drill.connectHe ?? "",
});

const cardValues = (card: BookDrillCard | null) => ({
  situation_label_he: card?.situationLabelHe ?? "",
  subtitle_he: card?.subtitleHe ?? "",
  age_min_label: card?.ageMinLabel ?? "",
  level_label: card?.levelLabel ?? "",
  golden_rule_he: card?.goldenRuleHe ?? "",
  steps: card ? card.failureSteps.map(failureStepToRow) : [],
  phases: card ? card.phases.map(phaseToFormRow) : [],
  metrics: card ? card.metrics.map(metricToRow) : [],
});

type DrillValues = ReturnType<typeof drillValues>;
type CardValues = ReturnType<typeof cardValues>;

const changed = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
const orNull = (text: string) => text || null;
const countText = (count: number, one: string, many: string) => (count === 0 ? "ריק" : count === 1 ? one : `${count} ${many}`);

async function saveDrill(id: string, values: DrillValues): Promise<string | null> {
  const result = await updateDrill(id, {
    name_en: orNull(values.name_en),
    name_he: orNull(values.name_he),
    muscle_he: orNull(values.muscle_he),
    sets_he: orNull(values.sets_he),
    how_he: orNull(values.how_he),
    why_he: orNull(values.why_he),
    connect_he: orNull(values.connect_he),
  });
  return "error" in result ? result.error : null;
}

/** The card first, for its id, then its three lists. */
async function saveCard(drillId: string, values: CardValues): Promise<string | null> {
  const card = await upsertDrillCard(drillId, {
    situation_label_he: orNull(values.situation_label_he),
    subtitle_he: orNull(values.subtitle_he),
    age_min_label: orNull(values.age_min_label),
    level_label: orNull(values.level_label),
    golden_rule_he: orNull(values.golden_rule_he),
  });
  if ("error" in card) return card.error;
  const results = await Promise.all([
    saveFailureSteps(card.cardId, values.steps.map((row) => ({ text_he: row.text_he, is_final: Boolean(row.is_final) }))),
    savePhases(
      card.cardId,
      values.phases.map((phase) => ({
        number: phase.number !== "" ? parseInt(phase.number, 10) : null,
        name_he: phase.name_he,
        subtitle_he: orNull(phase.subtitle_he),
        drill_note_he: orNull(phase.drill_note_he),
        points: phase.points.map((point) => ({ text_he: point.text_he })),
      })),
    ),
    saveMetrics(
      card.cardId,
      values.metrics.map((row) => ({ label_he: row.label_he, before_he: orNull(row.before_he), target_he: orNull(row.target_he) })),
    ),
  ]);
  return results.flatMap((result) => ("error" in result ? [result.error] : []))[0] ?? null;
}

interface DrillCardFormProps {
  drill: BookDrill;
  card: BookDrillCard | null;
}

/** A drill's extended card, with the drill's own texts folded under it; one save for both. */
export function DrillCardForm({ drill, card }: DrillCardFormProps) {
  const router = useRouter();
  const [savedDrill, setSavedDrill] = useState(() => drillValues(drill));
  const [savedCard, setSavedCard] = useState(() => cardValues(card));
  const [base, setBase] = useState(savedDrill);
  const [values, setValues] = useState(savedCard);
  const [saving, startSave] = useTransition();

  const drillChanged = changed(base, savedDrill);
  // Changing only the drill's texts never makes an empty card.
  const cardChanged = changed(values, savedCard);
  const dirty = drillChanged || cardChanged;
  useUnsavedWarning(dirty);

  const setDrill = (changes: Partial<DrillValues>) => setBase((current) => ({ ...current, ...changes }));
  const setCard = (changes: Partial<CardValues>) => setValues((current) => ({ ...current, ...changes }));

  const save = () =>
    startSave(async () => {
      if (drillChanged) {
        const problem = await saveDrill(drill.id, base);
        if (problem) return void toast.error(problem);
        setSavedDrill(base);
      }
      if (cardChanged) {
        const problem = await saveCard(drill.id, values);
        if (problem) return void toast.error(problem);
        setSavedCard(values);
      }
      toast.success("הכרטיס נשמר");
      router.refresh();
    });

  return (
    <div className="space-y-3">
      <div>
        <Link
          href={`/admin/book/parameters/${drill.parameterId}?section=drills`}
          onClick={(event) => {
            if (!confirmLeaving(dirty)) event.preventDefault();
          }}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground lg:min-h-8"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          תרגילי הפרמטר
        </Link>
        <h1 className="break-words text-xl font-bold leading-snug lg:text-2xl">{base.name_he || base.name_en || "תרגיל ללא שם"}</h1>
        <p className="text-sm text-muted-foreground">{card ? "כרטיס מורחב" : "עוד אין כרטיס מורחב. הוא נוצר בשמירה הראשונה."}</p>
      </div>

      <FoldSection title="פרטי הכרטיס" defaultOpen>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="card-situation" label="תווית מצב" placeholder="למשל: מצב שגיאה" value={values.situation_label_he} onChange={(situation_label_he) => setCard({ situation_label_he })} disabled={saving} />
          <TextField id="card-subtitle" label="כותרת משנה" value={values.subtitle_he} onChange={(subtitle_he) => setCard({ subtitle_he })} disabled={saving} />
          <TextField id="card-age" label="גיל מינימלי" placeholder="למשל: גיל 12 ומעלה" value={values.age_min_label} onChange={(age_min_label) => setCard({ age_min_label })} disabled={saving} />
          <TextField id="card-level" label="רמה" placeholder="למשל: מתקדם" value={values.level_label} onChange={(level_label) => setCard({ level_label })} disabled={saving} />
          <AreaField id="card-rule" label="כלל הזהב" value={values.golden_rule_he} onChange={(golden_rule_he) => setCard({ golden_rule_he })} disabled={saving} className="sm:col-span-2" />
        </div>
      </FoldSection>

      <FoldSection title="שלבי השגיאה" summary={countText(values.steps.length, "שלב אחד", "שלבים")}>
        <RepeatableRows<FailureStepRow> rows={values.steps} columns={FAILURE_STEP_COLUMNS} onChange={(steps) => setCard({ steps })} newRow={newFailureStepRow} addLabel="הוספת שלב" />
      </FoldSection>

      <FoldSection title="שלבי האימון" summary={countText(values.phases.length, "שלב אחד", "שלבים")}>
        <DrillPhasesEditor phases={values.phases} onChange={(phases) => setCard({ phases })} />
      </FoldSection>

      <FoldSection title="מדדים" summary={countText(values.metrics.length, "מדד אחד", "מדדים")}>
        <RepeatableRows<MetricRow> rows={values.metrics} columns={METRIC_COLUMNS} onChange={(metrics) => setCard({ metrics })} newRow={newMetricRow} addLabel="הוספת מדד" />
      </FoldSection>

      <FoldSection title="פרטי התרגיל" summary={[base.sets_he, base.muscle_he].filter(Boolean).join(" · ") || "שם, סטים והסברים"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField id="drill-he" label="שם בעברית" value={base.name_he} onChange={(name_he) => setDrill({ name_he })} disabled={saving} />
          <TextField id="drill-en" label="שם באנגלית" ltr value={base.name_en} onChange={(name_en) => setDrill({ name_en })} disabled={saving} />
          <TextField id="drill-muscle" label="שריר, בטקסט חופשי" value={base.muscle_he} onChange={(muscle_he) => setDrill({ muscle_he })} disabled={saving} />
          <TextField id="drill-sets" label="סטים" value={base.sets_he} onChange={(sets_he) => setDrill({ sets_he })} disabled={saving} />
          <AreaField id="drill-how" label="איך מבצעים" rows={3} value={base.how_he} onChange={(how_he) => setDrill({ how_he })} disabled={saving} />
          <AreaField id="drill-why" label="למה" rows={3} value={base.why_he} onChange={(why_he) => setDrill({ why_he })} disabled={saving} />
          <AreaField id="drill-connect" label="חיבור למשחק" value={base.connect_he} onChange={(connect_he) => setDrill({ connect_he })} disabled={saving} className="sm:col-span-2" />
        </div>
      </FoldSection>

      {dirty && (
        <SaveBar
          saving={saving}
          onSave={save}
          onCancel={() => {
            setBase(savedDrill);
            setValues(savedCard);
          }}
        />
      )}
    </div>
  );
}
