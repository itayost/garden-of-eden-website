"use client";

import type { FormEvent, ReactNode, RefObject } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AgreementLayoutProps {
  onSubmit: (event: FormEvent) => void;
  loading: boolean;
  /** The one main button: said the same in the phone's bar and in the side card. */
  submitLabel: string;
  loadingLabel: string;
  /** Beside the button in the phone's bar. */
  bar?: ReactNode;
  /** The computer's side card, above the button. */
  side: ReactNode;
  children: ReactNode;
}

/**
 * An agreement screen: the form, and one lime button that is always in reach.
 * On a phone it sits in a bar at the bottom of the screen, on a computer in
 * the summary card beside the form.
 */
export function AgreementLayout({ onSubmit, loading, submitLabel, loadingLabel, bar, side, children }: AgreementLayoutProps) {
  const button = (className: string) => (
    <Button type="submit" variant="brand" disabled={loading} className={`h-[50px] rounded-xl text-base ${className}`}>
      {loading && <Loader2 className="size-[19px] animate-spin motion-reduce:animate-none" aria-hidden />}
      {loading ? loadingLabel : submitLabel}
    </Button>
  );
  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start lg:gap-7"
    >
      <div className="space-y-[18px] lg:space-y-5">{children}</div>
      <aside className="hidden lg:sticky lg:top-[92px] lg:block">
        <div className="flex flex-col gap-4 rounded-2xl border border-forest/12 bg-white p-5">
          {side}
          {button("w-full")}
        </div>
      </aside>
      <div className="sticky bottom-0 z-30 -mx-4 mt-[18px] flex items-center gap-3.5 border-t border-forest/12 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        {bar && <div className="max-w-[40%] shrink-0 leading-tight">{bar}</div>}
        {button("min-w-0 flex-1")}
      </div>
    </form>
  );
}

/** A screen's title with what sits at its far end. */
export function AgreementTitle({
  headingRef,
  end,
  children,
}: {
  headingRef?: RefObject<HTMLHeadingElement | null>;
  end?: ReactNode;
  children: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-extrabold leading-tight outline-none lg:text-[28px]">
        {children}
      </h1>
      {end}
    </div>
  );
}

/** A quiet step back beside a title. */
export function TextButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold underline underline-offset-[3px] disabled:opacity-60"
    >
      {children}
    </button>
  );
}
