import { cn } from "@/lib/utils";
import { formatNumber } from "../../lib/report-view";
import type { GoalLane, ReportPhoto, StoryGame, StoryVisual, StripDay } from "../../lib/story";
import { CountUp } from "./CountUp";
import type { StoryTone } from "./StoryDeck";

// Moves start when their card comes up: `group-data-[active=true]/card:` (written out in full, so Tailwind finds it).
const MOVE = "transition-all duration-1000 ease-[cubic-bezier(.2,.8,.2,1)] delay-200 motion-reduce:transition-none";

const isDark = (tone: StoryTone) => tone === "ink" || tone === "field";

function decimalsOf(value: number): number {
  return formatNumber(value).split(".")[1]?.length ?? 0;
}

/** A pitch in thin lines behind the cover; its centre circle sits where the player's face does. */
export function Pitch({ spot }: { spot: boolean }) {
  return (
    <svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-20 h-full w-full" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="2">
        <line x1="-40" y1="392" x2="400" y2="392" />
        <circle cx="180" cy="392" r="86" />
        <rect x="66" y="528" width="228" height="140" />
        <rect x="124" y="598" width="112" height="60" />
      </g>
      {spot && <circle cx="180" cy="392" r="6" fill="currentColor" />}
    </svg>
  );
}

/** The closing card's half of a pitch: the halfway line and the centre circle. */
export function Arc() {
  return (
    <svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-20 h-full w-full" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="2">
        <line x1="-40" y1="372" x2="400" y2="372" />
        <circle cx="180" cy="372" r="86" />
      </g>
    </svg>
  );
}

/**
 * The player on the cover: the cut-out standing at the bottom, or a plain
 * photo in a circle inside the pitch's centre circle. Only a public avatar of
 * the project's own storage reaches here (`reportPhoto()`).
 */
export function CoverPhoto({ photo }: { photo: ReportPhoto }) {
  return photo.cutout ? (
    // eslint-disable-next-line @next/next/no-img-element -- a stored avatar, drawn as is
    <img
      src={photo.url}
      alt=""
      draggable={false}
      className="absolute bottom-0 left-1/2 -z-10 h-[min(56%,calc(100%-15rem))] w-auto max-w-[94%] -translate-x-1/2 object-contain object-bottom"
    />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- a stored avatar, drawn as is
    <img
      src={photo.url}
      alt=""
      draggable={false}
      className="absolute left-1/2 top-[61.25%] -z-10 size-[clamp(140px,46vw,200px)] -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-ink object-cover"
    />
  );
}

/** Three cones on a dashed run: the drill card's picture. */
export function Cones() {
  return (
    <svg viewBox="0 0 320 84" className="h-auto w-full max-w-[300px]" aria-hidden="true">
      <path d="M40 70H292" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 7" opacity="0.5" />
      <path d="M24 70l14-7v14z" fill="currentColor" opacity="0.5" />
      {[72, 168, 264].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="72" rx="24" ry="6" fill="currentColor" />
          <path d={`M${x - 17} 70L${x - 4} 20Q${x} 14 ${x + 4} 20L${x + 17} 70Z`} fill="currentColor" />
          <path d={`M${x - 11} 50H${x + 11}`} strokeWidth="5" style={{ stroke: "var(--story-bg)" }} />
        </g>
      ))}
    </svg>
  );
}

/** "2 אימונים השבוע" and the seven days, the days trained filling in one by one. */
function DaysPicture({ total, days, focus }: { total: number; days: StripDay[]; focus: string[] }) {
  const trained = days.filter((day) => day.trained);
  return (
    <>
      <div className="flex items-center gap-3.5">
        <span className="text-[72px] font-black leading-[0.9] tabular-nums">
          <CountUp value={total} />
        </span>
        <span className="grid text-xl font-extrabold leading-tight">
          {total === 1 ? "אימון השבוע" : "אימונים השבוע"}
          {focus.length > 0 && <span className="line-clamp-2 text-[15px] font-medium opacity-75">{focus.join(", ")}</span>}
        </span>
      </div>
      <p className="sr-only">ימי האימון: {trained.map((day) => day.label).join(", ")}</p>
      <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-hidden="true">
        {days.map((day) => (
          <li
            key={day.date}
            className={cn(
              "grid justify-items-center gap-1 rounded-[14px] bg-ink/[0.07] pb-3 pt-4 transition-colors duration-300 motion-reduce:transition-none",
              day.trained && "group-data-[active=true]/card:bg-ink group-data-[active=true]/card:text-brand-lime",
            )}
            style={day.trained ? { transitionDelay: `${250 + trained.indexOf(day) * 120}ms` } : undefined}
          >
            <span className="text-[21px] font-extrabold leading-tight">{day.letter}</span>
            <span className="text-[13px] font-medium tabular-nums opacity-70">{day.label}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

/** Where each card lands, by how many there are: [sideways px, turn deg]. The first word sits on the right, where a Hebrew reader starts. */
const SPREAD: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, -2]],
  2: [
    [54, 6],
    [-54, -6],
  ],
  3: [
    [92, 7],
    [0, -2],
    [-92, -7],
  ],
};

/** What the coaches marked, as green cards dealt out from a stack. */
function MarksPicture({ words }: { words: string[] }) {
  const spread = SPREAD[words.length] ?? SPREAD[1];
  // The middle card lies on top.
  const order = words.length === 3 ? [0, 2, 1] : words.map((_, k) => k);
  return (
    <>
      <div className="relative h-[190px] w-full" aria-hidden="true">
        {order.map((k) => (
          <span
            key={words[k]}
            style={{ "--x": `${spread[k][0]}px`, "--r": `${spread[k][1]}deg` } as React.CSSProperties}
            className={cn(
              "absolute bottom-3 left-1/2 -ml-[50px] grid h-[146px] w-[100px] origin-bottom place-items-center rounded-xl bg-brand-lime p-2.5 text-center text-lg font-black leading-tight text-ink shadow-[0_0_0_3px_var(--story-bg)]",
              "[transform:translateX(0)_rotate(0deg)] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] delay-200 motion-reduce:transition-none",
              "group-data-[active=true]/card:[transform:translateX(var(--x))_rotate(var(--r))]",
            )}
          >
            {words[k]}
          </span>
        ))}
      </div>
      <p className="sr-only">{words.join(", ")}</p>
      <p className="mt-3.5 text-center text-[15px] font-bold text-brand-lime">מה המאמנים סימנו השבוע</p>
    </>
  );
}

function Moon() {
  return (
    <svg viewBox="0 0 80 80" className="size-[68px] flex-none" aria-hidden="true">
      <circle cx="40" cy="42" r="30" className="fill-brand-lime" />
      <circle cx="55" cy="31" r="26" style={{ fill: "var(--story-bg)" }} />
      <circle cx="66" cy="62" r="2.5" className="fill-paper" />
      <circle cx="16" cy="14" r="2" className="fill-paper" />
      <circle cx="74" cy="12" r="1.6" className="fill-paper" />
    </svg>
  );
}

function checkinsLine(count: number): string {
  return count === 1 ? "צ'ק-אין אחד השבוע" : `${count} צ'ק-אינים השבוע`;
}

/** Sleep under the moon, a dot per Check-in, and the next game's ticket when the part names it. */
function NightPicture({ sleepAverage, checkins, game }: { sleepAverage: number | null; checkins: number; game: StoryGame | null }) {
  const big = sleepAverage ?? checkins;
  return (
    <>
      <div className="flex items-center gap-3.5">
        <Moon />
        <span className="text-[64px] font-black leading-[0.9] tabular-nums">
          <CountUp value={big} decimals={decimalsOf(big)} />
        </span>
        <span className="grid text-lg font-extrabold leading-tight">
          {sleepAverage === null ? (
            checkins === 1 ? "צ'ק-אין השבוע" : "צ'ק-אינים השבוע"
          ) : (
            <>
              שעות שינה
              <span className="text-sm font-medium opacity-75">בממוצע ללילה</span>
            </>
          )}
        </span>
      </div>
      {sleepAverage !== null && checkins > 0 && (
        <p className="mt-4 flex items-center gap-1.5 text-[15px] font-bold">
          <span className="me-1.5 flex gap-1.5" aria-hidden="true">
            {Array.from({ length: Math.min(checkins, 7) }, (_, k) => (
              <span key={k} className="size-2.5 rounded-full bg-brand-lime" />
            ))}
          </span>
          {checkinsLine(checkins)}
        </p>
      )}
      {game && <Ticket game={game} onDark />}
    </>
  );
}

/** The next game as a ticket: the day and date torn off from the opponent. */
function Ticket({ game, onDark }: { game: StoryGame; onDark: boolean }) {
  return (
    <div
      className={cn(
        "mt-4.5 grid grid-cols-[auto_minmax(0,1fr)] overflow-hidden rounded-xl",
        onDark ? "bg-paper text-ink" : "bg-ink text-paper",
      )}
    >
      <div className="relative grid content-center border-e-2 border-dashed border-current/35 px-4 py-2.5 text-center before:absolute before:-end-2 before:-top-2 before:size-4 before:rounded-full before:bg-[var(--story-bg)] after:absolute after:-bottom-2 after:-end-2 after:size-4 after:rounded-full after:bg-[var(--story-bg)]">
        <span className="text-[13px] font-bold opacity-70">{game.dayName}</span>
        <span className="text-[22px] font-black leading-none tabular-nums">{game.label}</span>
      </div>
      <div className="grid content-center px-4 py-2.5">
        <span className="text-[13px] font-bold opacity-70">המשחק הבא</span>
        <span className="text-[19px] font-extrabold leading-tight">מול {game.opponent}</span>
      </div>
    </div>
  );
}

/** The picture beside a part of the text. */
export function StoryPicture({ visual, tone }: { visual: StoryVisual; tone: StoryTone }) {
  switch (visual.kind) {
    case "days":
      return <DaysPicture total={visual.total} days={visual.days} focus={visual.focus} />;
    case "marks":
      return <MarksPicture words={visual.words} />;
    case "night":
      return <NightPicture sleepAverage={visual.sleepAverage} checkins={visual.checkins} game={visual.game} />;
    case "game":
      return <Ticket game={visual.game} onDark={isDark(tone)} />;
  }
}

/**
 * A Goal as a running lane: the start on the right, the target's finish line
 * on the left, and the player's marker running to where they are now.
 */
export function GoalLaneView({ lane, metric }: { lane: GoalLane; metric: string }) {
  return (
    <div className="relative mt-4 pt-11" style={{ "--p": `${lane.percent}%` } as React.CSSProperties}>
      {lane.now && (
        <span
          className={cn(
            "absolute start-0 top-0 translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-sm font-extrabold text-brand-lime",
            "after:absolute after:left-1/2 after:top-full after:-ml-1.5 after:border-[6px] after:border-transparent after:border-t-ink",
            MOVE,
            "group-data-[active=true]/card:start-[var(--p)]",
          )}
        >
          עכשיו {lane.now}
        </span>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={lane.percent}
        aria-label={`ההתקדמות ביעד: ${metric}`}
        className="relative h-4 rounded-full bg-ink/10"
      >
        <span className={cn("absolute inset-y-0 start-0 w-0 rounded-full bg-ink", MOVE, "group-data-[active=true]/card:w-[var(--p)]")} />
        <span
          className="absolute -inset-y-[7px] end-0 w-2.5 [background-size:10px_10px]"
          style={{ backgroundImage: "conic-gradient(#1A1A1A 25%, transparent 0 50%, #1A1A1A 0 75%, transparent 0)" }}
        />
        <span
          className={cn(
            "absolute start-0 top-1/2 size-6 -translate-y-1/2 translate-x-1/2 rounded-full border-[3px] border-ink bg-brand-lime",
            MOVE,
            "group-data-[active=true]/card:start-[var(--p)]",
          )}
        />
      </div>
      <div className="mt-3 flex justify-between gap-3 text-sm">
        {lane.start !== null && (
          <span>
            <b className="me-1 text-lg font-black tabular-nums">{lane.start}</b>בהתחלה
          </span>
        )}
        <span className="ms-auto">
          <b className="me-1 text-lg font-black tabular-nums">{lane.end}</b>היעד
        </span>
      </div>
    </div>
  );
}
