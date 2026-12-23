"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

export type AgreementStep = "details" | "sign";

const HISTORY_KEY = "joinStep";

const stepInHistory = (state: unknown): AgreementStep =>
  (state as Record<string, unknown> | null)?.[HISTORY_KEY] === "sign" ? "sign" : "details";

/**
 * The two screens of one agreement form. Signing opens only once the details
 * are valid, and gets a history entry of its own, so the phone's back button
 * returns to the details instead of leaving the page and losing them.
 */
export function useAgreementSteps<T extends FieldValues>(form: UseFormReturn<T>, details: readonly Path<T>[]) {
  const [step, setStep] = useState<AgreementStep>("details");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);

  useEffect(() => {
    const onPop = (event: PopStateEvent) => setStep(stepInHistory(event.state));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // A new screen starts at its top, and a screen reader hears its title.
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const toSign = useCallback(async () => {
    if (!(await form.trigger(details, { shouldFocus: true }))) return;
    window.history.pushState({ [HISTORY_KEY]: "sign" }, "");
    setStep("sign");
  }, [form, details]);

  const toDetails = useCallback(() => window.history.back(), []);

  /** A detail that went wrong after all is shown on its own screen. */
  const onInvalid = useCallback(
    (errors: object) => {
      if (details.some((name) => name in errors)) toDetails();
    },
    [details, toDetails],
  );

  return { step, headingRef, toSign, toDetails, onInvalid };
}
