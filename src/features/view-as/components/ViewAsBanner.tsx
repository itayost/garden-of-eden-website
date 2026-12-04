"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Clock, Eye, Loader2, Lock, LogOut } from "lucide-react";
import { toast } from "sonner";
import { VIEW_AS_BLOCKED_HEADER, VIEW_AS_EXIT_PATH, minutesLeft } from "../lib/rules";
import { VIEW_AS_READ_ONLY_TITLE, readOnlyDescription } from "./ViewAsContext";

interface ViewAsBannerProps {
  name: string;
  firstName: string;
  /** Branch names and age group, already joined. */
  details: string;
  expiresAt: number;
}

/** Minutes left at which the time chip turns to a warning. */
const ENDING_SOON_MINUTES = 5;

function nowUnix(): number {
  return Math.floor(Date.now() / 1000);
}

/**
 * The fixed bar over the trainee area while a staff member views it as a
 * player: who, read only, time left, switch and leave. Leaving is a plain
 * form post to the exit route, the one write the middleware lets through.
 */
export function ViewAsBanner({ name, firstName, details, expiresAt }: ViewAsBannerProps) {
  const [left, setLeft] = useState(() => minutesLeft(expiresAt, nowUnix()));
  // Which button sent the page away, so neither is pressed twice while it goes.
  const [leaving, setLeaving] = useState<"switch" | "exit" | null>(null);

  useEffect(() => {
    const tick = () => {
      const next = minutesLeft(expiresAt, nowUnix());
      setLeft(next);
      // The middleware drops an expired cookie and sends staff back to /admin.
      if (next === 0) window.location.reload();
    };
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  // A page restored with the back button must not keep its buttons locked.
  useEffect(() => {
    const reset = () => setLeaving(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  // Every write is refused by the middleware while a view is open; a server
  // action then fails with that refusal. Say why, once, instead of a bare error.
  useEffect(() => {
    const original = window.fetch;
    const watched: typeof window.fetch = async (...args) => {
      const response = await original(...args);
      if (response.status === 403 && response.headers.get(VIEW_AS_BLOCKED_HEADER) === "1") {
        toast(VIEW_AS_READ_ONLY_TITLE, { id: "view-as-blocked", description: readOnlyDescription(firstName) });
      }
      return response;
    };
    window.fetch = watched;
    return () => {
      if (window.fetch === watched) window.fetch = original;
    };
  }, [firstName]);

  const endingSoon = left <= ENDING_SOON_MINUTES;

  return (
    // A landmark, not a live region: the minutes change every few seconds and
    // must not be read out each time. Only the warning below is announced.
    <aside
      aria-label={`צופה כשחקן: ${name}`}
      className="fixed inset-x-0 top-0 z-[60] flex h-14 items-center gap-3 bg-ink px-3 text-white sm:gap-4 sm:px-6"
    >
      <span className="sr-only" aria-live="polite">
        {endingSoon ? `הצפייה תיסגר בעוד ${left} דקות` : ""}
      </span>
      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand-lime">
        <Eye className="size-5 text-ink" aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col leading-tight sm:flex-row sm:items-baseline sm:gap-2.5">
        <span className="hidden text-[15px] text-neutral-300 sm:inline">צופה כשחקן:</span>
        <strong className="truncate text-[15px] font-bold sm:text-lg">
          <span className="sm:hidden">צופה כ</span>
          {name}
        </strong>
        {details && <span className="hidden truncate text-sm text-neutral-400 md:inline">{details}</span>}
        <span className="text-xs text-neutral-400 sm:hidden">
          קריאה בלבד · <span className={cn(endingSoon && "font-semibold text-warning")}>עוד {left} דק׳</span>
        </span>
      </div>
      <span className="hidden h-[30px] shrink-0 items-center gap-1.5 rounded-full border border-neutral-600 px-3 text-[13px] text-neutral-200 sm:flex">
        <Lock className="size-3.5 text-brand-lime" aria-hidden="true" />
        קריאה בלבד
      </span>
      <span
        className={cn(
          "hidden h-[30px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[13px] lg:flex",
          endingSoon ? "border-warning font-semibold text-warning" : "border-neutral-600 text-neutral-200",
        )}
      >
        <Clock className="size-3.5" aria-hidden="true" />
        נסגר בעוד {left} דקות
      </span>
      <form
        method="post"
        action={VIEW_AS_EXIT_PATH}
        onSubmit={(event) => (leaving ? event.preventDefault() : setLeaving("switch"))}
        className="hidden shrink-0 md:block"
      >
        <input type="hidden" name="then" value="pick" />
        <button
          type="submit"
          aria-disabled={leaving !== null}
          aria-busy={leaving === "switch"}
          className="h-11 rounded-[10px] border border-neutral-500 px-4 aria-disabled:cursor-wait aria-disabled:opacity-70 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
        >
          החלפת שחקן
        </button>
      </form>
      <form
        method="post"
        action={VIEW_AS_EXIT_PATH}
        onSubmit={(event) => (leaving ? event.preventDefault() : setLeaving("exit"))}
        className="shrink-0"
      >
        <button
          type="submit"
          aria-disabled={leaving !== null}
          aria-busy={leaving === "exit"}
          className="flex h-11 items-center gap-2 rounded-[10px] bg-brand-lime aria-disabled:cursor-wait aria-disabled:opacity-70 px-3.5 text-sm font-bold text-ink transition-colors hover:bg-brand-lime-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-4"
        >
          {leaving === "exit" ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="size-4" aria-hidden="true" />
          )}
          <span className="sm:hidden">יציאה</span>
          <span className="hidden sm:inline">יציאה מהצפייה</span>
        </button>
      </form>
    </aside>
  );
}
