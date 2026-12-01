"use client";

import { useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type StoryTone = "lime" | "paper" | "ink" | "field";

export interface StoryCard {
  key: string;
  tone: StoryTone;
  /** Names the card for a screen reader: "2 מתוך 5: השבוע במספרים". */
  label: string;
  body: React.ReactNode;
}

const TONES: Record<StoryTone, string> = {
  lime: "bg-brand-lime text-ink",
  paper: "bg-paper text-ink",
  ink: "bg-ink text-paper",
  field: "bg-forest text-paper",
};

/** The next button stands out on its card: ink on light grounds, lime on dark ones. */
const NEXT_BUTTON: Record<StoryTone, string> = {
  lime: "bg-ink text-paper",
  paper: "bg-ink text-paper",
  ink: "bg-brand-lime text-ink",
  field: "bg-brand-lime text-ink",
};

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Ticks across the top: every card up to this one filled, like a story's progress. */
function Ticks({ count, at }: { count: number; at: number }) {
  return (
    <div className="flex gap-1" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className={cn("h-[3px] flex-1 rounded-full bg-current", index <= at ? "opacity-100" : "opacity-25")}
        />
      ))}
    </div>
  );
}

/**
 * The report as full-screen cards swiped sideways, one idea per card. Swiping
 * is the browser's own scroll snap; the buttons and the arrow keys move one
 * card at a time (in RTL the next card is to the left). A card taller than the
 * screen scrolls inside itself.
 */
export function StoryDeck({ cards, label }: { cards: StoryCard[]; label: string }) {
  const deck = useRef<HTMLDivElement>(null);

  function show(index: number) {
    const target = deck.current?.children[Math.max(0, Math.min(index, cards.length - 1))];
    target?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest", inline: "start" });
  }

  function current(): number {
    const element = deck.current;
    if (!element || element.clientWidth === 0) return 0;
    // RTL scrollLeft runs from 0 to negative values in current browsers.
    return Math.round(Math.abs(element.scrollLeft) / element.clientWidth);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(current() + 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      show(current() - 1);
    }
  }

  return (
    <div className="relative mx-auto h-[100svh] w-full overflow-hidden sm:h-[min(100svh-3rem,880px)] sm:max-w-[430px] sm:rounded-[28px] sm:shadow-[0_24px_60px_-28px_rgb(10_31_10/0.55)]">
      <div
        ref={deck}
        role="region"
        aria-roledescription="סיפור"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="peer flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((card, index) => (
          <section
            key={card.key}
            role="group"
            aria-roledescription="כרטיס"
            aria-label={card.label}
            className={cn(
              "flex h-full w-full shrink-0 snap-start snap-always flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(0.875rem,env(safe-area-inset-top))]",
              TONES[card.tone],
            )}
          >
            <Ticks count={cards.length} at={index} />
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pt-5">{card.body}</div>
            <div className="flex items-center justify-between pt-4">
              {index > 0 ? (
                <button
                  type="button"
                  onClick={() => show(index - 1)}
                  aria-label="לכרטיס הקודם"
                  className="grid size-11 place-items-center rounded-full border-[1.5px] border-current opacity-70 transition-opacity hover:opacity-100"
                >
                  <ArrowRight className="size-5" aria-hidden="true" />
                </button>
              ) : (
                <span />
              )}
              {index < cards.length - 1 && (
                <button
                  type="button"
                  onClick={() => show(index + 1)}
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-transform active:scale-95",
                    NEXT_BUTTON[card.tone],
                  )}
                >
                  הבא
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </section>
        ))}
      </div>
      {/* The deck's focus ring, drawn over the cards in lime and ink so it shows on every ground. */}
      <div className="pointer-events-none absolute inset-0 hidden rounded-[inherit] shadow-[inset_0_0_0_3px_#CDEA68,inset_0_0_0_6px_#1A1A1A] peer-focus-visible:block" />
    </div>
  );
}
