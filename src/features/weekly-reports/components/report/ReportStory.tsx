import Link from "next/link";
import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import type { BodyFacts, DrillCandidate, GoalFact } from "../../lib/fact-sheet/types";
import type { ParentPlan, ReportPageView } from "../../lib/queries/report-page-view";
import { bodyRows, planBoxLines } from "../../lib/report-view";
import { reportWeekLabel } from "../../lib/report-week";
import { goalLane, readingSeconds, settleTones, type StoryPiece, type StoryVisual } from "../../lib/story";
import { CountUp } from "./CountUp";
import { StoryDeck, type StoryCard, type StoryTone } from "./StoryDeck";
import { Arc, Cones, CoverPhoto, GoalLaneView, Pitch, StoryPicture } from "./StoryPictures";

const WHATSAPP_URL = "https://wa.me/972525779446";
const WHATSAPP_NUMBER = "052-5779446";
const MAX_GOALS = 3;
/** Time to take in a part's picture, on top of reading its words. */
const PICTURE_SECONDS = 2;

const PILL = "inline-flex h-12 w-full items-center justify-center rounded-full px-6 text-base font-bold transition-colors";
const PILL_LIME = `${PILL} bg-brand-lime text-ink hover:bg-brand-lime-hover`;
const PILL_LINE = `${PILL} border-[1.5px] border-current hover:bg-white/10`;

/** A number from the Fact sheet inside the text: lime on the dark cards, a lime marker on paper, ink on lime. */
const MARK: Record<StoryTone, string> = {
  paper: "rounded bg-brand-lime px-1 text-ink [box-decoration-break:clone]",
  lime: "rounded bg-ink px-1 text-brand-lime [box-decoration-break:clone]",
  ink: "bg-transparent text-brand-lime",
  field: "bg-transparent text-brand-lime",
};

type PieceKind = StoryVisual["kind"] | "none";

/** Each part's colour by its picture, a second choice for when the card before has the first. */
const PIECE_TONES: Record<PieceKind, readonly StoryTone[]> = {
  days: ["paper", "lime"],
  marks: ["ink", "field"],
  night: ["field", "ink"],
  game: ["paper", "lime"],
  none: ["ink", "field"],
};

const PIECE_NAMES: Record<PieceKind, string> = {
  days: "האימונים",
  marks: "מה המאמנים סימנו",
  night: "שינה",
  game: "המשחק הבא",
  none: "מהמאמנים",
};

const isDark = (tone: StoryTone) => tone === "ink" || tone === "field";

function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[30px] font-black leading-[1.05] tracking-[-0.02em] text-balance">{children}</h2>;
}

function Cover({ view }: { view: ReportPageView }) {
  const week = reportWeekLabel(view.weekStart);
  return (
    <>
      <Pitch spot={view.photo === null} />
      {view.photo && <CoverPhoto photo={view.photo} />}
      <h1 className="text-[clamp(56px,19vw,88px)] font-black leading-[0.92] tracking-[-0.035em] [overflow-wrap:anywhere]">
        {view.firstName}
      </h1>
      <p className="mt-2.5 text-lg font-bold">{view.audience === "player" ? `השבוע שלך, ${week}` : `הדוח השבועי, ${week}`}</p>
      <p className="absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex justify-center">
        <span className="rounded-full bg-ink px-4 py-2 text-[15px] font-extrabold text-brand-lime">הקישו להמשך</span>
      </p>
    </>
  );
}

/** A part of the approved text under its picture; the last part is signed. */
function Piece({ piece, tone, signed }: { piece: StoryPiece; tone: StoryTone; signed: boolean }) {
  return (
    <>
      {piece.visual && (
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          <StoryPicture visual={piece.visual} tone={tone} />
        </div>
      )}
      <p
        className={cn(
          "text-pretty text-[clamp(20px,6vw,24px)] font-semibold leading-[1.42] tracking-[-0.01em]",
          piece.visual ? "mt-5" : "my-auto",
        )}
      >
        {piece.runs.map((run, k) =>
          run.known ? (
            <mark key={k} className={cn("font-extrabold", MARK[tone])}>
              {run.text}
            </mark>
          ) : (
            <Fragment key={k}>{run.text}</Fragment>
          ),
        )}
      </p>
      {signed && (
        <p className={cn("mt-3.5 text-[15px] font-extrabold", isDark(tone) ? "text-brand-lime" : "text-ink")}>
          צוות גארדן אוף עדן
        </p>
      )}
    </>
  );
}

function unitLine(goal: GoalFact, lowerIsBetter: boolean): string {
  return [goal.unit.trim(), lowerIsBetter ? "פחות זה טוב יותר" : ""].filter((part) => part !== "").join(". ");
}

/** One Goal large, with the share of the way done; two or three as a list of lanes. */
function Goals({ goals, player }: { goals: readonly GoalFact[]; player: boolean }) {
  const shown = goals.slice(0, MAX_GOALS);
  const title = shown.length === 1 ? (player ? "היעד שלך" : "היעד") : player ? "היעדים שלך" : "היעדים";
  if (shown.length === 1) {
    const goal = shown[0];
    const lane = goalLane(goal);
    const unit = unitLine(goal, lane.lowerIsBetter);
    return (
      <>
        <CardTitle>{title}</CardTitle>
        <p className="mt-3.5 text-[22px] font-extrabold leading-tight">{goal.metric}</p>
        {unit && <p className="mt-0.5 text-[15px] opacity-75">{unit}</p>}
        <p className="mt-auto text-[84px] font-black leading-none tracking-[-0.03em] tabular-nums">
          <CountUp value={lane.percent} />%
        </p>
        <p className="mt-1.5 text-lg font-bold">מהדרך ליעד</p>
        <GoalLaneView lane={lane} metric={goal.metric} />
      </>
    );
  }
  return (
    <>
      <CardTitle>{title}</CardTitle>
      <ul className="my-auto space-y-7">
        {shown.map((goal, index) => {
          const lane = goalLane(goal);
          const unit = unitLine(goal, lane.lowerIsBetter);
          return (
            <li key={`${goal.metric}-${index}`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-lg font-bold">{goal.metric}</span>
                <span className="text-[28px] font-black tabular-nums">
                  <CountUp value={lane.percent} />%
                </span>
              </div>
              {unit && <p className="text-sm opacity-75">{unit}</p>}
              <GoalLaneView lane={lane} metric={goal.metric} />
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Drills({ drills, player }: { drills: readonly DrillCandidate[]; player: boolean }) {
  return (
    <>
      <CardTitle>{drills.length === 1 ? "תרגיל לשבוע" : "תרגילים לשבוע"}</CardTitle>
      <div className="flex min-h-0 flex-1 items-center justify-center py-4">
        <Cones />
      </div>
      <ul className="border-b-[1.5px] border-current">
        {drills.map((drill) => (
          <li key={drill.id} className="border-t-[1.5px] border-current py-4">
            {player ? (
              <Link
                href={`/dashboard/book/drills/${drill.id}`}
                className="text-xl font-black underline decoration-2 underline-offset-[6px] hover:decoration-brand-lime"
              >
                {drill.name}
              </Link>
            ) : (
              <p className="text-xl font-black">{drill.name}</p>
            )}
            {drill.why && <p className="mt-1 text-[15px] opacity-80">{drill.why}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}

function Body({ body }: { body: BodyFacts }) {
  const rows = bodyRows(body);
  const note = body.dietitianNote?.trim();
  return (
    <>
      <CardTitle>מדידה מ-{shortDate(body.date)}</CardTitle>
      {rows.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
          {rows.map((row) => (
            <div key={row.label}>
              <dt className="text-sm opacity-75">{row.label}</dt>
              <dd className="text-2xl font-black tabular-nums">
                {row.value}
                {row.change && (
                  // Its own direction, so the sign stays before the number.
                  <span dir="ltr" className="ms-1 text-sm font-medium opacity-75">
                    ({row.change})
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {note && (
        <p className="mt-6 text-base">
          <span className="font-bold">המלצת התזונאית: </span>
          <span className="whitespace-pre-line">{note}</span>
        </p>
      )}
    </>
  );
}

function Contact() {
  return (
    <p className="mt-5 text-center text-sm opacity-80">
      שאלה? כתבו לנו בוואטסאפ:{" "}
      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4" dir="ltr">
        {WHATSAPP_NUMBER}
      </a>
    </p>
  );
}

/** An online-only player books nothing: the first link opens their workouts instead. */
function PlayerClose({ onlineOnly }: { onlineOnly: boolean }) {
  return (
    <>
      <Arc />
      <h2 className="text-[52px] font-black leading-none tracking-[-0.02em]">ממשיכים</h2>
      <p className="mt-3 text-[19px]">{onlineOnly ? "נתראה באימון הבא באפליקציה." : "נתראה באימון הבא."}</p>
      <div className="mt-auto space-y-3 pt-8">
        <Link href={onlineOnly ? "/dashboard/workout" : "/dashboard/schedule"} className={PILL_LIME}>
          {onlineOnly ? "לאימונים שלי" : "לקביעת אימון"}
        </Link>
        <Link href="/dashboard" className={PILL_LINE}>
          לאפליקציה
        </Link>
      </div>
    </>
  );
}

/** The sessions left large while a Card runs; otherwise the plan box's lines. */
function ParentClose({ plan, firstName }: { plan: ParentPlan | null; firstName: string }) {
  const running = plan !== null && plan.status !== "expired" && plan.status !== "cancelled";
  const sessions = running && plan.sessionsLeft !== null && plan.sessionsLeft > 0 ? plan.sessionsLeft : null;
  return (
    <>
      <Arc />
      <CardTitle>{plan ? `המסלול של ${firstName}` : "תודה שקראתם"}</CardTitle>
      {plan && sessions !== null && (
        <>
          <p className="mt-7 text-[84px] font-black leading-none tabular-nums">
            <CountUp value={sessions} />
          </p>
          <p className="mt-1.5 text-lg font-bold">{sessions === 1 ? "אימון נשאר בכרטיסייה" : "אימונים נשארו בכרטיסייה"}</p>
          <p className="mt-2 text-lg">בתוקף עד {shortDate(plan.endsOn)}</p>
        </>
      )}
      {plan && sessions === null && (
        <ul className="mt-4 space-y-1 text-lg">
          {planBoxLines(plan).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <div className="mt-auto pt-8">
        {plan?.renewUrl && (
          <a href={plan.renewUrl} className={PILL_LIME}>
            לחידוש המסלול
          </a>
        )}
        <Contact />
      </div>
    </>
  );
}

interface Part {
  key: string;
  name: string;
  tones: readonly StoryTone[];
  seconds: number;
  body: (tone: StoryTone) => React.ReactNode;
}

function pieceText(piece: StoryPiece): string {
  return piece.runs.map((run) => run.text).join("");
}

function pieceName(piece: StoryPiece): string {
  const visual = piece.visual;
  if (visual?.kind === "night" && visual.game) return "שינה ומשחק";
  return PIECE_NAMES[visual?.kind ?? "none"];
}

/** One card per part the week has; a part with nothing in it is left out. */
function cardsOf(view: ReportPageView): StoryCard[] {
  const player = view.audience === "player";
  const body = view.body;
  const hasBody = body !== null && (bodyRows(body).length > 0 || Boolean(body.dietitianNote?.trim()));
  const goals = Math.min(view.goals.length, MAX_GOALS);
  const parts: (Part | null)[] = [
    { key: "cover", name: "פתיחה", tones: ["lime"], seconds: 5, body: () => <Cover view={view} /> },
    ...view.pieces.map(
      (piece, k): Part => ({
        key: `piece-${k}`,
        name: pieceName(piece),
        tones: PIECE_TONES[piece.visual?.kind ?? "none"],
        seconds: readingSeconds(pieceText(piece)) + (piece.visual ? PICTURE_SECONDS : 0),
        body: (tone) => <Piece piece={piece} tone={tone} signed={k === view.pieces.length - 1} />,
      }),
    ),
    goals > 0
      ? {
          key: "goals",
          name: "היעדים",
          tones: ["paper", "lime"],
          seconds: 5 + 2 * goals,
          body: () => <Goals goals={view.goals} player={player} />,
        }
      : null,
    view.drills.length > 0
      ? {
          key: "drills",
          name: "תרגילים",
          tones: ["lime", "paper"],
          seconds: 5 + 2 * view.drills.length,
          body: () => <Drills drills={view.drills} player={player} />,
        }
      : null,
    hasBody && body ? { key: "body", name: "מדידה", tones: ["paper", "lime"], seconds: 8, body: () => <Body body={body} /> } : null,
    player
      ? { key: "close", name: "ממשיכים", tones: ["field", "ink"], seconds: 6, body: () => <PlayerClose onlineOnly={view.onlineOnly} /> }
      : {
          key: "close",
          name: "המסלול",
          tones: ["field", "ink"],
          seconds: 6,
          body: () => <ParentClose plan={view.plan} firstName={view.firstName} />,
        },
  ];
  const kept = parts.filter((part): part is Part => part !== null);
  const tones = settleTones(kept.map((part) => part.tones));
  return kept.map((part, k) => ({
    key: part.key,
    tone: tones[k],
    seconds: part.seconds,
    label: `${k + 1} מתוך ${kept.length}: ${part.name}`,
    body: part.body(tones[k]),
  }));
}

/** The story's cards in their deck: the report page's body, and the staff preview's (which sets its own height). */
export function ReportStoryDeck({ view, className }: { view: ReportPageView; className?: string }) {
  const label = view.audience === "player" ? "הדוח השבועי שלך" : `הדוח השבועי של ${view.firstName}`;
  return <StoryDeck cards={cardsOf(view)} label={label} className={className} />;
}

/**
 * The Weekly report page, for the parent or the player: the week told as a
 * story. The approved text runs in parts, each beside the picture of what it
 * talks about; every number on a card comes from code (the stored Fact sheet,
 * the Plan queue), and the only words from the model are the approved text.
 */
export function ReportStory({ view }: { view: ReportPageView }) {
  return (
    <main id="main-content" className="min-h-[100svh] bg-paper sm:bg-[#e8e8e0] sm:py-6">
      <ReportStoryDeck view={view} />
    </main>
  );
}
