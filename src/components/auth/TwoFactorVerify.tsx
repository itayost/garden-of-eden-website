"use client";

/**
 * TwoFactorVerify - 2FA verification component for login
 *
 * Used during login when user has MFA enabled but hasn't verified
 * this session (transitioning from aal1 to aal2).
 */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { listFactors, verifyMFA } from "@/lib/auth/mfa";
import { TwoFactorLoading } from "./TwoFactorStage";
import styles from "./two-factor.module.css";

const CODE_LENGTH = 6;

interface TwoFactorVerifyProps {
  onSuccess: () => void;
  onCancel?: () => void;
}

export function TwoFactorVerify({ onSuccess, onCancel }: TwoFactorVerifyProps) {
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch factor ID on mount
  useEffect(() => {
    const fetchFactor = async () => {
      const result = await listFactors();

      if ("error" in result) {
        setError(result.error);
        setInitializing(false);
        return;
      }

      // Find the first verified TOTP factor
      const verifiedFactor = result.factors.find(
        (factor) => factor.status === "verified"
      );

      if (verifiedFactor) {
        setFactorId(verifiedFactor.id);
      } else {
        setError("לא נמצא אימות דו-שלבי פעיל");
      }

      setInitializing(false);
    };

    fetchFactor();
  }, []);

  const handleVerify = async () => {
    if (!factorId) {
      setError("חסר מזהה גורם אימות");
      return;
    }

    if (code.length !== CODE_LENGTH || !/^\d+$/.test(code)) {
      setError("נא להזין קוד בן 6 ספרות");
      return;
    }

    setLoading(true);
    setError(null);

    const result = await verifyMFA(factorId, code);

    if ("error" in result) {
      setError(result.error);
      setLoading(false);
      setCode("");
      inputRef.current?.focus();
      return;
    }

    onSuccess();
  };

  const handleCodeChange = (value: string) => {
    // Only allow digits, up to the code length
    const digits = value.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
    setError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!loading) handleVerify();
  };

  if (initializing) return <TwoFactorLoading />;

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div>
        <h2 className={styles.formTitle}>אימות דו-שלבי</h2>
        <p className={styles.formText}>הזינו את קוד האימות מאפליקציית האימות שלכם</p>
      </div>
      <div>
        <label htmlFor="verify-totp-code" className={styles.label}>
          קוד אימות
        </label>
        {/* One real field under six drawn cells, so pasting and code autofill work as in any field. */}
        <div className={styles.rail} dir="ltr">
          <input
            ref={inputRef}
            id="verify-totp-code"
            type="text"
            inputMode="numeric"
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            onSelect={(e) => {
              // The drawn cells have no caret, so typing always goes on from the end.
              const field = e.currentTarget;
              if (field.selectionStart === field.selectionEnd) field.setSelectionRange(code.length, code.length);
            }}
            maxLength={CODE_LENGTH}
            autoComplete="one-time-code"
            autoFocus
            readOnly={loading}
            disabled={!factorId}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "verify-totp-error" : undefined}
          />
          <div className={styles.cells} aria-hidden>
            {Array.from({ length: CODE_LENGTH }, (_, i) => (
              <span key={i} data-current={i === Math.min(code.length, CODE_LENGTH - 1) || undefined}>
                {code[i]}
              </span>
            ))}
          </div>
        </div>
        {error && (
          <p id="verify-totp-error" role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </div>
      <button type="submit" className={styles.action} disabled={loading || !factorId}>
        {loading ? "מאמת..." : "אמת"}
      </button>
      {onCancel && (
        <button type="button" className={styles.cancel} onClick={onCancel} disabled={loading}>
          ביטול
        </button>
      )}
    </form>
  );
}
