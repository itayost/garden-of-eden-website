"use client";

import { createContext, useContext, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export type StoryTone = "lime" | "paper" | "ink" | "field";

export interface StoryCard {
  key: string;
  tone: StoryTone;
  /** Names the card for a screen reader: "2 מתוך 7: האימונים". */
  label: string;
  /** How long the card stays up before the deck moves on. */
  seconds: number;
  body: React.ReactNode;
}

/** `--story-bg` lets a picture cut a shape in the card's own colour (the ticket's notches, the moon). */
const TONES: Record<StoryTone, string> = {
  lime: "bg-brand-lime text-ink [--story-bg:var(--color-brand-lime)]",
  paper: "bg-paper text-ink [--story-bg:var(--color-paper)]",
  ink: "bg-ink text-paper [--story-bg:var(--color-ink)]",
  field: "bg-forest text-paper [--story-bg:var(--color-forest)]",
};

/** The ticks and the bar: ink on the light cards, paper on the dark ones. */
const CHROME: Record<StoryTone, string> = {
  lime: "[--story-chrome:var(--color-ink)]",
  paper: "[--story-chrome:var(--color-ink)]",
  ink: "[--story-chrome:var(--color-paper)]",
  field: "[--story-chrome:var(--color-paper)]",
};

const HOLD_MS = 220;
const SWIPE_PX = 40;
const MOVE_PX = 10;

const ActiveCard = createContext(false);

/** True inside the card on screen: a count-up starts when its card comes up. */
export function useActiveCard(): boolean {
  return useContext(ActiveCard);
}

function subscribeVisibility(onChange: () => void): () => void {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** True while the tab is in the background, so the story waits for the reader. */
function useHidden(): boolean {
  return useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
}

/**
 * The report as a story: one card at a time, moving on by itself when the
 * tick at the top fills (each card's time comes from its text). A tap on the
 * left two thirds goes forward, on the right third back (the next card is on
 * the left in Hebrew); a swipe to the right goes forward; holding a finger
 * pauses, and so do the pause button, the space bar and a hidden tab. The
 * arrow keys move one card. With reduced motion the tick does not run, so
 * the story moves only when the reader moves it. The last card stays.
 */
export function StoryDeck({ cards, label, className }: { cards: StoryCard[]; label: string; className?: string }) {
  const [index, setIndex] = useState(0);
  // Bumped on every move, so the tick of a card shown again starts from empty.
  const [run, setRun] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const hidden = useHidden();
  const running = !paused && !held && !hidden;

  const down = useRef<{ x: number; y: number } | null>(null);
  const holdTimer = useRef(0);
  const holding = useRef(false);
  const swallowClick = useRef(false);

  const last = cards.length - 1;
  const current = cards[index];

  function go(target: number, dir: 1 | -1) {
    setDirection(dir);
    setIndex(Math.max(0, Math.min(last, target)));
    setRun((value) => value + 1);
  }
  const forward = () => {
    if (index < last) go(index + 1, 1);
  };
  const back = () => go(index - 1, -1);

  function hold(on: boolean) {
    holding.current = on;
    setHeld(on);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    swallowClick.current = false;
    if ((event.target as HTMLElement).closest("a, button:not([data-zone])")) return;
    down.current = { x: event.clientX, y: event.clientY };
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => hold(true), HOLD_MS);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = down.current;
    if (!start || holding.current) return;
    if (Math.abs(event.clientX - start.x) > MOVE_PX || Math.abs(event.clientY - start.y) > MOVE_PX) {
      window.clearTimeout(holdTimer.current);
    }
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    window.clearTimeout(holdTimer.current);
    const start = down.current;
    down.current = null;
    if (!start) return;
    if (holding.current) {
      hold(false);
      swallowClick.current = true;
      return;
    }
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(event.clientY - start.y)) {
      swallowClick.current = true;
      if (dx > 0) forward();
      else back();
    }
  }

  function onPointerCancel() {
    window.clearTimeout(holdTimer.current);
    down.current = null;
    if (holding.current) hold(false);
  }

  function zone(move: () => void) {
    return () => {
      if (swallowClick.current) {
        swallowClick.current = false;
        return;
      }
      move();
    };
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      forward();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      back();
    } else if (event.key === " " && event.target === event.currentTarget) {
      event.preventDefault();
      setPaused((value) => !value);
    }
  }

  return (
    <div
      role="region"
      aria-roledescription="סיפור"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn(
        "group/deck relative mx-auto h-[100svh] w-full select-none overflow-hidden outline-none [-webkit-touch-callout:none] sm:h-[min(100svh-3rem,880px)] sm:max-w-[430px] sm:rounded-[28px] sm:shadow-[0_24px_60px_-28px_rgb(10_31_10/0.55)]",
        CHROME[current.tone],
        className,
      )}
    >
      <div
        className="absolute inset-0 touch-pan-y"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onContextMenu={(event) => event.preventDefault()}
      >
        <button
          type="button"
          data-zone
          aria-label="לכרטיס הקודם"
          onClick={zone(back)}
          className="absolute inset-y-0 start-0 z-10 w-1/3 cursor-pointer outline-none focus-visible:rounded-[24px] focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand-lime"
        />
        <button
          type="button"
          data-zone
          aria-label="לכרטיס הבא"
          onClick={zone(forward)}
          className="absolute inset-y-0 end-0 z-10 w-2/3 cursor-pointer outline-none focus-visible:rounded-[24px] focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-brand-lime"
        />
        {cards.map((card, k) => {
          const active = k === index;
          return (
            <section
              key={card.key}
              role="group"
              aria-roledescription="כרטיס"
              aria-label={card.label}
              aria-hidden={!active}
              inert={!active}
              data-active={active}
              className={cn(
                "group/card pointer-events-none absolute inset-0 z-20 flex flex-col overflow-hidden px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] [&_a]:pointer-events-auto [&_button]:pointer-events-auto",
                TONES[card.tone],
                active
                  ? cn(
                      "visible opacity-100 motion-reduce:animate-none",
                      direction > 0 ? "animate-[story-in-next_0.3s_ease-out]" : "animate-[story-in-back_0.3s_ease-out]",
                    )
                  : "invisible opacity-0",
              )}
            >
              <ActiveCard.Provider value={active}>{card.body}</ActiveCard.Provider>
            </section>
          );
        })}
      </div>

      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex gap-1 transition-opacity",
          held && "opacity-0",
        )}
      >
        {cards.map((card, k) => (
          <span
            key={card.key}
            className="h-[3px] flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--story-chrome)_28%,transparent)]"
          >
            <span
              key={k === index ? `on-${run}` : "off"}
              className={cn(
                "block h-full origin-right bg-[var(--story-chrome)]",
                k < index ? "[transform:none]" : "[transform:scaleX(0)]",
                k === index &&
                  "[animation-fill-mode:forwards] [animation-name:story-tick] [animation-timing-function:linear] motion-reduce:[animation-name:none] motion-reduce:[transform:none]",
              )}
              style={
                k === index
                  ? { animationDuration: `${card.seconds}s`, animationPlayState: running ? "running" : "paused" }
                  : undefined
              }
              onAnimationEnd={k === index ? forward : undefined}
            />
          </span>
        ))}
      </div>

      <div
        className={cn(
          "pointer-events-none absolute inset-x-3 top-[calc(max(0.75rem,env(safe-area-inset-top))+0.5rem)] z-30 flex items-center justify-between text-[var(--story-chrome)] transition-opacity",
          held && "opacity-0",
        )}
      >
        <span className="text-sm font-extrabold">גארדן אוף עדן</span>
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          aria-pressed={paused}
          aria-label={paused ? "המשך" : "עצירה"}
          className="pointer-events-auto -me-2.5 grid size-11 place-items-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-brand-lime motion-reduce:hidden"
        >
          {paused ? <Play className="size-5" fill="currentColor" aria-hidden="true" /> : <Pause className="size-5" fill="currentColor" aria-hidden="true" />}
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        {current.label}
      </p>
      {/* The deck's focus ring, drawn over the cards in lime and ink so it shows on every ground. */}
      <div className="pointer-events-none absolute inset-0 z-40 hidden rounded-[inherit] shadow-[inset_0_0_0_3px_#CDEA68,inset_0_0_0_6px_#1A1A1A] group-focus-visible/deck:block" />
    </div>
  );
}
