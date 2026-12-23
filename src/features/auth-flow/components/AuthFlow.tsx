"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getSafeRedirectUrl } from "@/lib/utils/redirect";
import { formatPhoneToLocal, normalizePhoneIL } from "@/lib/validations/common";
import { ACCOUNT_BLOCKED_TEXT, BLOCKED_PARAM } from "@/lib/auth/account-block";
import { getOtpErrorMessage } from "@/lib/auth/otp-error-messages";
import {
  OTP_LENGTH,
  arrivalCookie,
  fillDigits,
  playsArrival,
  stepForPath,
  type FlowStep,
} from "../lib/flow";
import { AuthStage } from "./AuthStage";
import { useStageMotion } from "./use-stage-motion";

const RESEND_SECONDS = 60;
const EMPTY_CODE: string[] = Array(OTP_LENGTH).fill("");

function storedVerifyPhone(): string | null {
  try {
    return sessionStorage.getItem("verifyPhone");
  } catch {
    return null;
  }
}

/**
 * Sign-in as one continuous stage: the phone step at /auth/login and the
 * code step at /auth/verify share this component through the (flow) layout,
 * so moving between them animates instead of loading a page. The WhatsApp
 * OTP calls are the same as before; only the presentation changed.
 */
export function AuthFlow() {
  const pathname = usePathname();
  const router = useRouter();
  const urlStep = stepForPath(pathname);

  // The step the stage shows; the address follows it (and back/forward lead it).
  const [step, setStep] = useState<FlowStep>(urlStep);
  const stepRef = useRef<FlowStep>(urlStep);
  const [entering, setEntering] = useState(false);
  const [phone, setPhone] = useState("");
  const [verifyPhone, setVerifyPhone] = useState("");
  const [digits, setDigits] = useState<string[]>(EMPTY_CODE);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const digitRefs = useRef<Array<HTMLInputElement | null>>([]);

  const { refs, switchTo, arrive } = useStageMotion(urlStep);

  const goTo = (next: FlowStep, focus: boolean) => {
    stepRef.current = next;
    setStep(next);
    setFeedback(null);
    switchTo(next, () => {
      if (!focus) return;
      const target = next === "code" ? digitRefs.current[0] : phoneRef.current;
      target?.focus({ preventScroll: true });
    });
  };

  // The middleware ended a blocked account's session and sent it here.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has(BLOCKED_PARAM)) return;
    setFeedback({ text: ACCOUNT_BLOCKED_TEXT, isError: true });
  }, []);

  // Arriving at the code step needs the phone the code went to.
  useEffect(() => {
    if (urlStep !== "code") return;
    const stored = storedVerifyPhone();
    if (!stored) {
      router.replace("/auth/login");
      return;
    }
    setVerifyPhone(stored);
    setCountdown((n) => (n > 0 ? n : RESEND_SECONDS));
  }, [urlStep, router]);

  // Back and forward between the two addresses move the stage.
  useEffect(() => {
    if (entering || urlStep === stepRef.current) return;
    if (urlStep === "code" && !storedVerifyPhone()) return;
    goTo(urlStep, false);
    // goTo is recreated each render; the address is what this follows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlStep, entering]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const sendCode = async (e164: string) => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      phone: e164,
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
  };

  const submitPhone = async () => {
    const e164 = normalizePhoneIL(phone);
    if (!e164) {
      setFeedback({ text: "נא להזין מספר נייד ישראלי תקין (למשל 0501234567)", isError: true });
      return;
    }
    setFeedback(null);
    setLoading(true);
    try {
      await sendCode(e164);
      const redirect = getSafeRedirectUrl(new URLSearchParams(window.location.search).get("redirect"));
      sessionStorage.setItem("verifyPhone", e164);
      sessionStorage.setItem("redirectAfterAuth", redirect);
      setVerifyPhone(e164);
      setDigits(EMPTY_CODE);
      setCountdown(RESEND_SECONDS);
      goTo("code", true);
      router.push("/auth/verify");
    } catch (error: unknown) {
      console.error("Login error:", error);
      setFeedback({ text: getOtpErrorMessage(error), isError: true });
    } finally {
      setLoading(false);
    }
  };

  const submitCode = async () => {
    const code = digits.join("");
    if (code.length !== OTP_LENGTH) {
      setFeedback({ text: `נא להזין קוד בן ${OTP_LENGTH} ספרות`, isError: true });
      return;
    }
    setFeedback(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({ phone: verifyPhone, token: code, type: "sms" });
      if (error) throw error;

      const redirect = getSafeRedirectUrl(sessionStorage.getItem("redirectAfterAuth"));
      sessionStorage.removeItem("verifyPhone");
      sessionStorage.removeItem("redirectAfterAuth");
      if (playsArrival(redirect)) document.cookie = arrivalCookie();
      setEntering(true);
      setLoading(false);
      (document.activeElement as HTMLElement | null)?.blur();
      // A full load, so the new session cookies reach the server.
      arrive(() => window.location.assign(redirect));
    } catch (error: unknown) {
      console.error("Verify error:", error);
      setFeedback({ text: getOtpErrorMessage(error, "קוד האימות שגוי"), isError: true });
      setDigits(EMPTY_CODE);
      digitRefs.current[0]?.focus({ preventScroll: true });
      setLoading(false);
    }
  };

  const resend = async () => {
    if (countdown > 0 || resending) return;
    setResending(true);
    try {
      await sendCode(verifyPhone);
      setCountdown(RESEND_SECONDS);
      setFeedback({ text: "קוד חדש נשלח ב-WhatsApp", isError: false });
    } catch (error: unknown) {
      console.error("Resend error:", error);
      setFeedback({ text: getOtpErrorMessage(error, "שגיאה בשליחת קוד חדש"), isError: true });
    } finally {
      setResending(false);
    }
  };

  const editPhone = () => {
    goTo("phone", true);
    router.replace("/auth/login");
  };

  const typeDigit = (index: number, raw: string) => {
    const next = fillDigits(digits, index, raw);
    setDigits(next.digits);
    if (raw.replace(/\D/g, "")) digitRefs.current[next.focus]?.focus({ preventScroll: true });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || entering) return;
    if (stepRef.current === "phone") void submitPhone();
    else void submitCode();
  };

  return (
    <AuthStage
      refs={refs}
      step={entering ? null : step}
      entering={entering}
      loading={loading}
      phone={phone}
      onPhoneChange={setPhone}
      phoneRef={phoneRef}
      shownPhone={formatPhoneToLocal(verifyPhone)}
      digits={digits}
      digitRefs={digitRefs}
      onDigit={typeDigit}
      onDigitBack={(index) => {
        if (index > 0 && !digits[index]) digitRefs.current[index - 1]?.focus({ preventScroll: true });
      }}
      feedback={feedback}
      countdown={countdown}
      resending={resending}
      onResend={() => void resend()}
      onEditPhone={editPhone}
      onSubmit={onSubmit}
    />
  );
}
