import Image from "next/image";
import Link from "next/link";
import { shortDate } from "@/lib/utils/iso-date";
import type { BodyFacts, DrillCandidate, GoalFact } from "../../lib/fact-sheet/types";
import type { ParentPlan, ReportPageView } from "../../lib/queries/report-page-view";
import { bodyRows, goalLine, planBoxLines, type WeekHighlight } from "../../lib/report-view";
import { reportWeekLabel } from "../../lib/report-week";
import { StoryDeck, type StoryCard } from "./StoryDeck";

const WHATSAPP_URL = "https://wa.me/972525779446";
const WHATSAPP_NUMBER = "052-5779446";

const PILL = "inline-flex h-12 w-full items-center justify-center rounded-full px-6 text-base font-bold transition-colors";
const PILL_LIME = `${PILL} bg-brand-lime text-ink hover:bg-brand-lime-hover`;
const PILL_LINE = `${PILL} border-[1.5px] border-current hover:bg-white/10`;

function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[28px] font-black leading-[1.05] tracking-[-0.02em] text-balance">{children}</h2>;
}

/** A pitch in thin ink lines, the field the week was played on. */
function Pitch() {
  return (
    <svg viewBox="0 0 260 300" className="h-full max-h-[340px] w-full" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2">
        <rect x="10" y="10" width="240" height="280" rx="3" />
        <line x1="10" y1="150" x2="250" y2="150" />
        <circle cx="130" cy="150" r="38" />
        <rect x="70" y="10" width="120" height="46" />
        <rect x="100" y="10" width="60" height="18" />
        <rect x="70" y="244" width="120" height="46" />
        <rect x="100" y="272" width="60" height="18" />
      </g>
      <circle cx="130" cy="150" r="5" fill="currentColor" />
    </svg>
  );
}

function Cover({ view }: { view: ReportPageView }) {
  const week = reportWeekLabel(view.weekStart);
  return (
    <>
      <div className="flex items-center gap-2">
        <Image src="/logo-transparent.png" alt="" width={28} height={28} priority className="size-7 object-contain" />
        <span className="text-xs font-extrabold tracking-wide">GARDEN OF EDEN</span>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center py-4">
        <Pitch />
      </div>
      <h1 className="text-[clamp(52px,17vw,72px)] font-black leading-[0.95] tracking-[-0.03em] [overflow-wrap:anywhere]">
        {view.firstName || "הדוח השבועי"}
      </h1>
      <p className="mt-2 text-lg font-bold">{view.audience === "player" ? `השבוע שלך, ${week}` : `הדוח השבועי, ${week}`}</p>
    </>
  );
}

function Numbers({ highlights }: { highlights: readonly WeekHighlight[] }) {
  return (
    <>
      <CardTitle>השבוע במספרים</CardTitle>
      <dl className="mt-6 border-b-[1.5px] border-current">
        {highlights.map((tile) => (
          <div key={tile.label} className="flex items-baseline gap-4 border-t-[1.5px] border-current py-4">
            <dt>
              <span className="block text-lg font-bold">{tile.label}</span>
              {tile.detail && <span className="block text-sm opacity-75">{tile.detail}</span>}
            </dt>
            {/* Read after its label, shown before it. */}
            <dd className="order-first min-w-[4.5rem] text-[40px] font-black leading-none tabular-nums">{tile.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function Message({ text }: { text: string }) {
  return (
    <>
      <p className="whitespace-pre-line text-[17px] leading-[1.85]">{text}</p>
      <p className="mt-6 text-sm font-bold">
        צוות גארדן אוף עדן
      </p>
    </>
  );
}

function Goals({ goals, player }: { goals: readonly GoalFact[]; player: boolean }) {
  const title = goals.length === 1 ? (player ? "היעד שלך" : "היעד") : player ? "היעדים שלך" : "היעדים";
  return (
    <>
      <CardTitle>{title}</CardTitle>
      <ul className="mt-6 space-y-6">
        {goals.map((goal, index) => (
          <li key={`${goal.metric}-${index}`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-lg font-bold">{goal.metric}</span>
              <span className="text-2xl font-black tabular-nums">{goal.progressPercent}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={goal.progressPercent}
              aria-label={`ההתקדמות ביעד: ${goal.metric}`}
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink/10"
            >
              <span className="block h-full rounded-full bg-ink" style={{ width: `${Math.min(100, Math.max(0, goal.progressPercent))}%` }} />
            </div>
            <p className="mt-2 text-sm opacity-75">{goalLine(goal)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

function Drills({ drills, player }: { drills: readonly DrillCandidate[]; player: boolean }) {
  return (
    <>
      <CardTitle>{drills.length === 1 ? "תרגיל לשבוע" : "תרגילים לשבוע"}</CardTitle>
      <ul className="mt-6 border-b-[1.5px] border-current">
        {drills.map((drill) => (
          <li key={drill.id} className="border-t-[1.5px] border-current py-4">
            {player ? (
              <Link
                href={`/dashboard/book/drills/${drill.id}`}
                className="text-lg font-bold underline decoration-2 underline-offset-[6px] hover:decoration-brand-lime"
              >
                {drill.name}
              </Link>
            ) : (
              <p className="text-lg font-bold">{drill.name}</p>
            )}
            {drill.why && <p className="mt-1 text-sm opacity-75">{drill.why}</p>}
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
    <p className="mt-6 text-sm opacity-80">
      שאלה? כתבו לנו בוואטסאפ:{" "}
      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4" dir="ltr">
        {WHATSAPP_NUMBER}
      </a>
    </p>
  );
}

function PlayerClose() {
  return (
    <>
      <CardTitle>ממשיכים</CardTitle>
      <p className="mt-3 text-lg">נתראה באימון הבא.</p>
      <div className="mt-auto space-y-3 pt-8">
        <Link href="/dashboard" className={PILL_LIME}>
          לאפליקציה
        </Link>
        <Link href="/dashboard/schedule" className={PILL_LINE}>
          לקביעת אימון
        </Link>
      </div>
    </>
  );
}

function ParentClose({ plan }: { plan: ParentPlan | null }) {
  return (
    <>
      <CardTitle>{plan ? "המסלול" : "תודה שקראתם"}</CardTitle>
      {plan && (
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

/** One card per part the week has; a part with nothing in it is left out. */
function cardsOf(view: ReportPageView): StoryCard[] {
  const player = view.audience === "player";
  const hasBody = view.body !== null && (bodyRows(view.body).length > 0 || Boolean(view.body.dietitianNote?.trim()));
  const parts: (Omit<StoryCard, "label"> & { name: string } | null)[] = [
    { key: "cover", name: "פתיחה", tone: "lime", body: <Cover view={view} /> },
    view.highlights.length > 0
      ? { key: "numbers", name: "השבוע במספרים", tone: "paper", body: <Numbers highlights={view.highlights} /> }
      : null,
    { key: "message", name: "מה היה השבוע", tone: "ink", body: <Message text={view.text} /> },
    view.goals.length > 0
      ? { key: "goals", name: "היעדים", tone: "paper", body: <Goals goals={view.goals} player={player} /> }
      : null,
    view.drills.length > 0
      ? { key: "drills", name: "תרגילים", tone: "lime", body: <Drills drills={view.drills} player={player} /> }
      : null,
    hasBody && view.body ? { key: "body", name: "מדידה", tone: "paper", body: <Body body={view.body} /> } : null,
    player
      ? { key: "close", name: "ממשיכים", tone: "field", body: <PlayerClose /> }
      : { key: "close", name: "המסלול", tone: "field", body: <ParentClose plan={view.plan} /> },
  ];
  return parts
    .filter((part) => part !== null)
    .map(({ name, ...card }, index, all) => ({ ...card, label: `${index + 1} מתוך ${all.length}: ${name}` }));
}

/**
 * The Weekly report page, for the parent or the player: the week told as
 * story cards. Every number on a card comes from code (the stored Fact sheet,
 * the Plan queue); the only words from the model are the approved text.
 */
export function ReportStory({ view }: { view: ReportPageView }) {
  const cards = cardsOf(view);
  const label = view.audience === "player" ? "הדוח השבועי שלך" : `הדוח השבועי של ${view.firstName}`;
  return (
    <main id="main-content" className="min-h-[100svh] bg-paper sm:bg-[#e8e8e0] sm:py-6">
      <StoryDeck cards={cards} label={label} />
    </main>
  );
}
