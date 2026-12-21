"use client";

import Link from "next/link";
import { LOGO_PIECE_CLIPS } from "../lib/logo-pieces";
import { OTP_LENGTH, type FlowStep } from "../lib/flow";
import type { StageRefs } from "./use-stage-motion";
import styles from "./auth-flow.module.css";

type Props = {
  refs: StageRefs;
  /** The step people can use now; null while the stage hands off. */
  step: FlowStep | null;
  entering: boolean;
  loading: boolean;
  phone: string;
  onPhoneChange: (value: string) => void;
  phoneRef: React.RefObject<HTMLInputElement | null>;
  shownPhone: string;
  digits: string[];
  digitRefs: React.RefObject<Array<HTMLInputElement | null>>;
  onDigit: (index: number, raw: string) => void;
  onDigitBack: (index: number) => void;
  feedback: { text: string; isError: boolean } | null;
  countdown: number;
  resending: boolean;
  onResend: () => void;
  onEditPhone: () => void;
  onSubmit: (e: React.FormEvent) => void;
};

const TITLES: Record<FlowStep, [string, string]> = {
  phone: ["נכנסים", "לגארדן"],
  code: ["קוד", "האימות"],
};

/** Markup of the sign-in stage. Motion is applied by useStageMotion(). */
export function AuthStage({
  refs: { brand: brandRef, button: buttonRef, credential: credentialRef, deep: deepRef, form: formRef, hero: heroRef, instructions: instructionsRef, paper: paperRef, root: rootRef, trim: trimRef },
  step,
  entering,
  loading,
  feedback,
  countdown,
  digitRefs,
  digits,
  onDigit,
  onDigitBack,
  onEditPhone,
  onPhoneChange,
  onResend,
  onSubmit,
  phone,
  phoneRef,
  resending,
  shownPhone,
}: Props) {
  const off = (s: FlowStep) => step !== s;
  const buttonLabel =
    step === "code" ? (loading ? "מאמת..." : "אימות והתחברות") : loading ? "שולח..." : "שליחת קוד אימות";

  return (
    <main
      id="main-content"
      tabIndex={-1}
      ref={rootRef}
      className={`${styles.stage} outline-none`}
      data-state={entering ? "entering" : step}
    >
      <div className={styles.splash} data-af="splash" aria-hidden="true" />
      <div className={styles.rim} data-af="rim" aria-hidden="true" />
      <div ref={deepRef} className={`${styles.plate} ${styles.plateDeep}`} data-af="plate-deep" aria-hidden="true" />
      <div ref={trimRef} className={`${styles.plate} ${styles.plateTrim}`} data-af="plate-trim" aria-hidden="true" />
      <div ref={paperRef} className={`${styles.plate} ${styles.platePaper}`} aria-hidden="true">
        <div className={styles.plateHome} data-af="plate-home" />
      </div>
      <div ref={brandRef} className={styles.brand} role="img" aria-label="הלוגו של גארדן אוף עדן">
        {LOGO_PIECE_CLIPS.map((clip) => (
          <span key={clip} className={styles.piece} style={{ clipPath: clip }} data-af-piece="" />
        ))}
        {/* The same logo for light backgrounds, crossfaded in as the paper fills the screen. */}
        <span className={`${styles.piece} ${styles.pieceDark}`} data-af="brand-dark" />
      </div>

      <header ref={heroRef} className={styles.hero} data-af="hero">
        <p className={styles.eyebrow}>אקדמיית הכדורגל של הגארדן</p>
        <div className={styles.titles}>
          {(["phone", "code"] as const).map((s) => (
            <h1 key={s} className={styles.title} data-af-title={s} aria-hidden={off(s)}>
              {TITLES[s].map((word, i) => (
                <span key={word} className={styles.lineMask}>
                  <span className={styles.line} data-af-line="">
                    {word}
                  </span>
                  {i === 0 ? " " : null}
                </span>
              ))}
            </h1>
          ))}
        </div>
        <span className={styles.rule} data-af="rule" aria-hidden="true" />
      </header>

      <section ref={formRef} className={styles.formSlot} data-af="form" aria-label="טופס התחברות">
        <form className={styles.formContent} onSubmit={onSubmit} noValidate>
          <div ref={instructionsRef} className={styles.instructions} data-af="instructions">
            <div data-step="phone" inert={off("phone")} aria-hidden={off("phone")}>
              <h2>כניסה עם מספר נייד</h2>
              <p>נשלח לכם קוד אימות ב־WhatsApp.</p>
            </div>
            <div data-step="code" inert={off("code")} aria-hidden={off("code")}>
              <h2>הזינו את הקוד שקיבלתם</h2>
              <p>
                קוד אימות למספר <bdi dir="ltr">{shownPhone}</bdi>
              </p>
            </div>
          </div>

          <div className={styles.credentialLabel} data-af="credential-label">
            <label data-step="phone" htmlFor="phone" inert={off("phone")} aria-hidden={off("phone")}>
              מספר נייד
            </label>
            <label data-step="code" htmlFor="digit-1" inert={off("code")} aria-hidden={off("code")}>
              קוד בן שש ספרות
            </label>
          </div>

          <div ref={credentialRef} className={styles.credential} data-af="credential">
            <input
              ref={phoneRef}
              id="phone"
              className={styles.phoneInput}
              data-step="phone"
              inert={off("phone")}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0501234567"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              aria-invalid={feedback?.isError && step === "phone" ? true : undefined}
              aria-describedby="auth-feedback"
              disabled={loading}
            />
            <div className={styles.digits} data-step="code" inert={off("code")} role="group" aria-label="קוד האימות">
              {Array.from({ length: OTP_LENGTH }, (_, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    digitRefs.current[i] = el;
                  }}
                  id={`digit-${i + 1}`}
                  className={styles.digit}
                  data-af-digit=""
                  type="text"
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  aria-label={`ספרה ${i + 1} מתוך ${OTP_LENGTH}`}
                  aria-invalid={feedback?.isError && step === "code" ? true : undefined}
                  aria-describedby="auth-feedback"
                  value={digits[i]}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => onDigit(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace") onDigitBack(i);
                  }}
                  disabled={loading}
                />
              ))}
            </div>
            <div className={styles.digitLines} aria-hidden="true">
              {Array.from({ length: OTP_LENGTH - 1 }, (_, i) => (
                <span key={i} data-af-digit-line="" />
              ))}
            </div>
          </div>

          <button
            ref={buttonRef}
            className={styles.action}
            data-af="button"
            type="submit"
            disabled={loading || entering}
            aria-label={entering ? "הקוד אומת" : buttonLabel}
          >
            <span className={styles.lit} data-af="button-lit" aria-hidden="true" />
            <span data-step="phone" aria-hidden="true">
              {step === "phone" && loading ? "שולח..." : "שליחת קוד אימות"}
            </span>
            <span data-step="code" aria-hidden="true">
              {step === "code" && loading ? "מאמת..." : "אימות והתחברות"}
            </span>
            <span className={styles.confirmed} data-af="confirmed" aria-hidden="true">
              <i />
              הקוד אומת
            </span>
          </button>

          <div className={styles.meta} data-af="meta">
            <p className={styles.center} data-step="phone" inert={off("phone")} aria-hidden={off("phone")}>
              <Link href="/" className={styles.metaLink}>
                חזרה לדף הבית
              </Link>
            </p>
            <button
              type="button"
              className={`${styles.metaLink} ${styles.metaStart}`}
              data-step="code"
              inert={off("code")}
              onClick={onResend}
              disabled={countdown > 0 || resending}
            >
              {resending
                ? "שולח..."
                : countdown > 0
                  ? `שליחה מחדש בעוד ${countdown}`
                  : "שליחת קוד מחדש"}
            </button>
            <button
              type="button"
              className={`${styles.metaLink} ${styles.metaEnd}`}
              data-step="code"
              inert={off("code")}
              onClick={onEditPhone}
            >
              שינוי מספר טלפון
            </button>
          </div>

          <p
            id="auth-feedback"
            className={styles.feedback}
            data-af="feedback"
            data-tone={feedback && !feedback.isError ? "ok" : undefined}
            role="status"
          >
            {feedback?.text}
          </p>
        </form>
      </section>
    </main>
  );
}
